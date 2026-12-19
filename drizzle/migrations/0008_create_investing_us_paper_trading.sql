CREATE TABLE public.paper_portfolios (
  user_id uuid PRIMARY KEY,
  cash_balance numeric NOT NULL DEFAULT 100000 CHECK (cash_balance >= 0),
  initial_cash numeric NOT NULL DEFAULT 100000 CHECK (initial_cash > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.paper_portfolios TO authenticated;
GRANT ALL ON public.paper_portfolios TO service_role;
ALTER TABLE public.paper_portfolios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Investors read own paper portfolio" ON public.paper_portfolios FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.paper_positions (
  user_id uuid NOT NULL,
  symbol text NOT NULL,
  quantity numeric NOT NULL CHECK (quantity > 0),
  total_cost numeric NOT NULL CHECK (total_cost >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, symbol)
);
GRANT SELECT ON public.paper_positions TO authenticated;
GRANT ALL ON public.paper_positions TO service_role;
ALTER TABLE public.paper_positions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Investors read own paper positions" ON public.paper_positions FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE TABLE public.paper_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  symbol text NOT NULL,
  side text NOT NULL CHECK (side IN ('buy', 'sell')),
  order_type text NOT NULL CHECK (order_type IN ('market', 'limit', 'stop')),
  quantity numeric NOT NULL CHECK (quantity > 0),
  limit_price numeric CHECK (limit_price > 0),
  stop_price numeric CHECK (stop_price > 0),
  reserved_cash numeric NOT NULL DEFAULT 0 CHECK (reserved_cash >= 0),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'filled', 'cancelled')),
  filled_price numeric CHECK (filled_price > 0),
  realized_pnl numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  filled_at timestamptz,
  cancelled_at timestamptz,
  CHECK ((order_type = 'limit') = (limit_price IS NOT NULL)),
  CHECK ((order_type = 'stop') = (stop_price IS NOT NULL)),
  CHECK (order_type <> 'stop' OR side = 'sell')
);
CREATE INDEX paper_orders_user_created_idx ON public.paper_orders (user_id, created_at DESC);
CREATE INDEX paper_orders_open_idx ON public.paper_orders (user_id, status) WHERE status = 'open';
GRANT SELECT ON public.paper_orders TO authenticated;
GRANT ALL ON public.paper_orders TO service_role;
ALTER TABLE public.paper_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Investors read own paper orders" ON public.paper_orders FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.fill_paper_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_order public.paper_orders%ROWTYPE;
  v_position public.paper_positions%ROWTYPE;
  v_price numeric;
  v_cost numeric;
  v_average numeric;
  v_available numeric;
BEGIN
  SELECT * INTO v_order FROM public.paper_orders WHERE id = p_order_id AND user_id = (select auth.uid()) FOR UPDATE;
  IF NOT FOUND OR v_order.status <> 'open' THEN RETURN; END IF;

  SELECT close INTO v_price FROM public.daily_candles WHERE symbol = v_order.symbol ORDER BY date DESC LIMIT 1;
  IF v_price IS NULL OR v_price <= 0 THEN RETURN; END IF;
  IF v_order.order_type = 'limit' AND ((v_order.side = 'buy' AND v_price > v_order.limit_price) OR (v_order.side = 'sell' AND v_price < v_order.limit_price)) THEN RETURN; END IF;
  IF v_order.order_type = 'stop' AND v_price > v_order.stop_price THEN RETURN; END IF;

  v_cost := round(v_order.quantity * v_price, 2);
  IF v_order.side = 'buy' THEN
    IF v_order.order_type = 'market' THEN
      UPDATE public.paper_portfolios SET cash_balance = cash_balance - v_cost, updated_at = now() WHERE user_id = v_order.user_id AND cash_balance >= v_cost;
      IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient buying power for this market order'; END IF;
    ELSE
      UPDATE public.paper_portfolios SET cash_balance = cash_balance + v_order.reserved_cash - v_cost, updated_at = now() WHERE user_id = v_order.user_id;
    END IF;
    INSERT INTO public.paper_positions (user_id, symbol, quantity, total_cost)
    VALUES (v_order.user_id, v_order.symbol, v_order.quantity, v_cost)
    ON CONFLICT (user_id, symbol) DO UPDATE SET quantity = public.paper_positions.quantity + EXCLUDED.quantity, total_cost = public.paper_positions.total_cost + EXCLUDED.total_cost, updated_at = now();
    UPDATE public.paper_orders SET status = 'filled', filled_price = v_price, reserved_cash = 0, filled_at = now() WHERE id = v_order.id;
  ELSE
    SELECT * INTO v_position FROM public.paper_positions WHERE user_id = v_order.user_id AND symbol = v_order.symbol FOR UPDATE;
    SELECT v_position.quantity - coalesce(sum(quantity), 0) INTO v_available FROM public.paper_orders WHERE user_id = v_order.user_id AND symbol = v_order.symbol AND side = 'sell' AND status = 'open' AND id <> v_order.id;
    v_available := coalesce(v_available, 0) + coalesce(v_position.quantity, 0) - coalesce((SELECT v_position.quantity - coalesce(sum(quantity), 0) FROM public.paper_orders WHERE user_id = v_order.user_id AND symbol = v_order.symbol AND side = 'sell' AND status = 'open' AND id <> v_order.id), 0);
    IF v_position.quantity IS NULL OR v_position.quantity < v_order.quantity + coalesce((SELECT sum(quantity) FROM public.paper_orders WHERE user_id = v_order.user_id AND symbol = v_order.symbol AND side = 'sell' AND status = 'open' AND id <> v_order.id), 0) THEN
      RAISE EXCEPTION 'Insufficient available shares for this sell order';
    END IF;
    v_average := v_position.total_cost / v_position.quantity;
    UPDATE public.paper_portfolios SET cash_balance = cash_balance + v_cost, updated_at = now() WHERE user_id = v_order.user_id;
    IF v_position.quantity = v_order.quantity THEN
      DELETE FROM public.paper_positions WHERE user_id = v_order.user_id AND symbol = v_order.symbol;
    ELSE
      UPDATE public.paper_positions SET quantity = quantity - v_order.quantity, total_cost = total_cost - round(v_average * v_order.quantity, 2), updated_at = now() WHERE user_id = v_order.user_id AND symbol = v_order.symbol;
    END IF;
    UPDATE public.paper_orders SET status = 'filled', filled_price = v_price, realized_pnl = round((v_price - v_average) * v_order.quantity, 2), filled_at = now() WHERE id = v_order.id;
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.fill_paper_order(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.fill_paper_order(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.execute_due_paper_orders()
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_order record;
BEGIN
  PERFORM 1 FROM public.paper_portfolios WHERE user_id = (select auth.uid()) FOR UPDATE;
  FOR v_order IN SELECT id FROM public.paper_orders WHERE user_id = (select auth.uid()) AND status = 'open' ORDER BY created_at, id LOOP
    PERFORM public.fill_paper_order(v_order.id);
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.execute_due_paper_orders() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.execute_due_paper_orders() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.place_paper_order(p_symbol text, p_side text, p_order_type text, p_quantity numeric, p_limit_price numeric DEFAULT NULL, p_stop_price numeric DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user uuid := (select auth.uid());
  v_id uuid;
  v_reserve numeric := 0;
  v_price numeric;
  v_available numeric;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  IF p_symbol !~ '^[A-Z.-]{1,10}$' THEN RAISE EXCEPTION 'Enter a valid symbol'; END IF;
  IF p_side NOT IN ('buy', 'sell') OR p_order_type NOT IN ('market', 'limit', 'stop') THEN RAISE EXCEPTION 'Invalid order'; END IF;
  IF p_quantity IS NULL OR p_quantity <= 0 OR p_quantity > 1000000 THEN RAISE EXCEPTION 'Quantity must be greater than zero'; END IF;
  IF p_order_type = 'limit' AND (p_limit_price IS NULL OR p_limit_price <= 0) THEN RAISE EXCEPTION 'Enter a valid limit price'; END IF;
  IF p_order_type = 'stop' AND (p_side <> 'sell' OR p_stop_price IS NULL OR p_stop_price <= 0) THEN RAISE EXCEPTION 'Stop-loss orders must be sell orders with a valid stop price'; END IF;
  INSERT INTO public.paper_portfolios (user_id) VALUES (v_user) ON CONFLICT (user_id) DO NOTHING;
  PERFORM 1 FROM public.paper_portfolios WHERE user_id = v_user FOR UPDATE;
  PERFORM public.execute_due_paper_orders();

  SELECT close INTO v_price FROM public.daily_candles WHERE symbol = p_symbol ORDER BY date DESC LIMIT 1;
  IF v_price IS NULL OR v_price <= 0 THEN RAISE EXCEPTION 'No stored closing price is available for %', p_symbol; END IF;
  IF p_side = 'sell' THEN
    SELECT p.quantity - coalesce((SELECT sum(o.quantity) FROM public.paper_orders o WHERE o.user_id = v_user AND o.symbol = p_symbol AND o.side = 'sell' AND o.status = 'open'), 0) INTO v_available FROM public.paper_positions p WHERE p.user_id = v_user AND p.symbol = p_symbol;
    IF coalesce(v_available, 0) < p_quantity THEN RAISE EXCEPTION 'Insufficient available shares'; END IF;
  END IF;
  IF p_side = 'buy' THEN
    v_reserve := round(p_quantity * CASE WHEN p_order_type = 'limit' THEN p_limit_price ELSE v_price END, 2);
    IF p_order_type = 'market' THEN v_reserve := 0; END IF;
    IF p_order_type = 'limit' THEN
      UPDATE public.paper_portfolios SET cash_balance = cash_balance - v_reserve, updated_at = now() WHERE user_id = v_user AND cash_balance >= v_reserve;
      IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient buying power'; END IF;
    END IF;
  END IF;
  INSERT INTO public.paper_orders (user_id, symbol, side, order_type, quantity, limit_price, stop_price, reserved_cash)
  VALUES (v_user, p_symbol, p_side, p_order_type, p_quantity, CASE WHEN p_order_type = 'limit' THEN p_limit_price END, CASE WHEN p_order_type = 'stop' THEN p_stop_price END, v_reserve)
  RETURNING id INTO v_id;
  IF p_order_type = 'market' THEN PERFORM public.fill_paper_order(v_id); END IF;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.place_paper_order(text, text, text, numeric, numeric, numeric) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.place_paper_order(text, text, text, numeric, numeric, numeric) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cancel_paper_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_order public.paper_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.paper_orders WHERE id = p_order_id AND user_id = (select auth.uid()) AND status = 'open' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Open order not found'; END IF;
  UPDATE public.paper_portfolios SET cash_balance = cash_balance + v_order.reserved_cash, updated_at = now() WHERE user_id = v_order.user_id;
  UPDATE public.paper_orders SET status = 'cancelled', reserved_cash = 0, cancelled_at = now() WHERE id = v_order.id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.cancel_paper_order(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_paper_order(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.reset_paper_portfolio()
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  DELETE FROM public.paper_orders WHERE user_id = (select auth.uid());
  DELETE FROM public.paper_positions WHERE user_id = (select auth.uid());
  INSERT INTO public.paper_portfolios (user_id, cash_balance, initial_cash, updated_at) VALUES ((select auth.uid()), 100000, 100000, now())
  ON CONFLICT (user_id) DO UPDATE SET cash_balance = 100000, initial_cash = 100000, updated_at = now();
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reset_paper_portfolio() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.reset_paper_portfolio() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_paper_prices(p_symbols text[])
RETURNS TABLE(symbol text, date date, close numeric)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT d.symbol, d.date, d.close FROM unnest(p_symbols) AS requested(symbol)
  CROSS JOIN LATERAL (SELECT c.symbol, c.date, c.close FROM public.daily_candles c WHERE c.symbol = requested.symbol ORDER BY c.date DESC LIMIT 1) d;
$$;
REVOKE EXECUTE ON FUNCTION public.get_paper_prices(text[]) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.get_paper_prices(text[]) TO authenticated, service_role;