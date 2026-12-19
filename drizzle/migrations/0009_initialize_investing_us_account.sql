CREATE OR REPLACE FUNCTION public.execute_due_paper_orders()
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_order record;
BEGIN
  IF (select auth.uid()) IS NULL THEN RAISE EXCEPTION 'Sign in required'; END IF;
  INSERT INTO public.paper_portfolios (user_id) VALUES ((select auth.uid())) ON CONFLICT (user_id) DO NOTHING;
  PERFORM 1 FROM public.paper_portfolios WHERE user_id = (select auth.uid()) FOR UPDATE;
  FOR v_order IN SELECT id FROM public.paper_orders WHERE user_id = (select auth.uid()) AND status = 'open' ORDER BY created_at, id LOOP
    PERFORM public.fill_paper_order(v_order.id);
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.execute_due_paper_orders() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.execute_due_paper_orders() TO authenticated, service_role;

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
  v_other_reserved numeric;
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
    INSERT INTO public.paper_positions (user_id, symbol, quantity, total_cost) VALUES (v_order.user_id, v_order.symbol, v_order.quantity, v_cost)
    ON CONFLICT (user_id, symbol) DO UPDATE SET quantity = public.paper_positions.quantity + EXCLUDED.quantity, total_cost = public.paper_positions.total_cost + EXCLUDED.total_cost, updated_at = now();
    UPDATE public.paper_orders SET status = 'filled', filled_price = v_price, reserved_cash = 0, filled_at = now() WHERE id = v_order.id;
  ELSE
    SELECT * INTO v_position FROM public.paper_positions WHERE user_id = v_order.user_id AND symbol = v_order.symbol FOR UPDATE;
    SELECT coalesce(sum(quantity), 0) INTO v_other_reserved FROM public.paper_orders WHERE user_id = v_order.user_id AND symbol = v_order.symbol AND side = 'sell' AND status = 'open' AND id <> v_order.id;
    IF v_position.quantity IS NULL OR v_position.quantity < v_order.quantity + v_other_reserved THEN RAISE EXCEPTION 'Insufficient available shares for this sell order'; END IF;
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