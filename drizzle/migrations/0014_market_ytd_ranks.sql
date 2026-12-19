CREATE OR REPLACE FUNCTION public.get_market_ytd()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  select coalesce(jsonb_object_agg(p.symbol, round((l.close / b.close - 1) * 100, 4)), '{}'::jsonb)
  from public.company_profiles p
  cross join lateral (select c.date, c.close from public.daily_candles c where c.symbol = p.symbol order by c.date desc limit 1) l
  cross join lateral (select c.close from public.daily_candles c where c.symbol = p.symbol and c.date < date_trunc('year', l.date)::date order by c.date desc limit 1) b
  where b.close > 0
$$;
GRANT EXECUTE ON FUNCTION public.get_market_ytd() TO anon, authenticated, service_role;