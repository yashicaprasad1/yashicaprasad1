CREATE OR REPLACE FUNCTION public.get_top_movers(p_limit integer DEFAULT 10)
RETURNS TABLE(symbol text, close numeric, change numeric, as_of date, direction text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH latest AS (
    SELECT p.symbol, (array_agg(c.close ORDER BY c.date DESC))[1] AS last_close,
           (array_agg(c.close ORDER BY c.date DESC))[2] AS prev_close, max(c.date) AS d
    FROM company_profiles p
    CROSS JOIN LATERAL (SELECT dc.date, dc.close FROM daily_candles dc WHERE dc.symbol = p.symbol ORDER BY dc.date DESC LIMIT 2) c
    GROUP BY p.symbol
  ), ranked AS (
    SELECT l.symbol, l.last_close, round((l.last_close / l.prev_close - 1) * 100, 4) AS chg, l.d
    FROM latest l WHERE l.prev_close > 0 AND l.d = (SELECT max(d) FROM latest)
  )
  (SELECT symbol::text, last_close, chg, d, 'gainer' FROM ranked WHERE chg > 0 ORDER BY chg DESC, symbol LIMIT least(greatest(p_limit, 1), 25))
  UNION ALL
  (SELECT symbol::text, last_close, chg, d, 'loser' FROM ranked WHERE chg < 0 ORDER BY chg ASC, symbol LIMIT least(greatest(p_limit, 1), 25));
$$;
GRANT EXECUTE ON FUNCTION public.get_top_movers(integer) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.get_market_sizes()
RETURNS TABLE(symbol text, size numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT p.symbol::text, coalesce(p.market_cap, p.aum)::numeric FROM company_profiles p WHERE coalesce(p.market_cap, p.aum) > 0;
$$;
GRANT EXECUTE ON FUNCTION public.get_market_sizes() TO anon, authenticated, service_role;