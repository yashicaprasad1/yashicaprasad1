ALTER TABLE public.company_profiles
  ADD COLUMN cagr_1y numeric,
  ADD COLUMN cagr_2y numeric,
  ADD COLUMN cagr_3y numeric,
  ADD COLUMN cagr_5y numeric,
  ADD COLUMN cagr_10y numeric,
  ADD COLUMN annual_returns jsonb,
  ADD COLUMN returns_as_of date;