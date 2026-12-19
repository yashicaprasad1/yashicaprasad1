create or replace function public.admin_data_health(p_symbols text[])
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare result jsonb;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  if coalesce(array_length(p_symbols, 1), 0) > 5000 then
    raise exception 'Too many symbols';
  end if;
  with u as (select distinct s as symbol from unnest(p_symbols) s),
  d as (select u.symbol, (select max(c.date) from daily_candles c where c.symbol = u.symbol) as last from u),
  m as (select u.symbol, date_trunc('month', (select max(c.date) from monthly_candles c where c.symbol = u.symbol))::date as last from u),
  p as (select u.symbol, cp.symbol is not null as present, cp.updated_at, cp.returns_as_of from u left join company_profiles cp on cp.symbol = u.symbol),
  dl as (select max(last) as latest from d),
  ml as (select max(last) as latest from m)
  select jsonb_build_object(
    'tracked', (select count(*) from u),
    'daily', jsonb_build_object(
      'rows', (select reltuples::bigint from pg_class where oid = 'public.daily_candles'::regclass),
      'latest', (select latest from dl),
      'current', (select count(*) from d, dl where d.last = dl.latest),
      'behind', (select count(*) from d, dl where d.last < dl.latest),
      'missing', (select count(*) from d where d.last is null),
      'issues', coalesce((select jsonb_agg(jsonb_build_object('symbol', x.symbol, 'last', x.last)) from (select d.symbol, d.last from d, dl where d.last is null or d.last < dl.latest order by d.last nulls first, d.symbol limit 50) x), '[]'::jsonb)),
    'monthly', jsonb_build_object(
      'rows', (select reltuples::bigint from pg_class where oid = 'public.monthly_candles'::regclass),
      'latest', (select latest from ml),
      'current', (select count(*) from m, ml where m.last = ml.latest),
      'behind', (select count(*) from m, ml where m.last < ml.latest),
      'missing', (select count(*) from m where m.last is null),
      'issues', coalesce((select jsonb_agg(jsonb_build_object('symbol', x.symbol, 'last', x.last)) from (select m.symbol, m.last from m, ml where m.last is null or m.last < ml.latest order by m.last nulls first, m.symbol limit 50) x), '[]'::jsonb)),
    'profiles', jsonb_build_object(
      'stored', (select count(*) from p where present),
      'missing', (select count(*) from p where not present),
      'newest', (select max(updated_at) from p),
      'oldest', (select min(updated_at) from p),
      'stale', (select count(*) from p where present and updated_at < now() - interval '10 days'),
      'returns_as_of', (select max(returns_as_of) from p),
      'without_returns', (select count(*) from p where present and returns_as_of is null),
      'issues', coalesce((select jsonb_agg(x.symbol) from (select symbol from p where not present order by symbol limit 50) x), '[]'::jsonb)),
    'financials', jsonb_build_object(
      'rows', (select count(*) from company_financials),
      'companies', (select count(distinct symbol) from company_financials),
      'newest', (select max(updated_at) from company_financials)),
    'accounts', jsonb_build_object(
      'portfolios', (select count(*) from paper_portfolios),
      'orders', (select count(*) from paper_orders),
      'watchlist_items', (select count(*) from watchlist_items),
      'admins', (select count(*) from user_roles where role = 'admin'))
  ) into result;
  return result;
end $$;