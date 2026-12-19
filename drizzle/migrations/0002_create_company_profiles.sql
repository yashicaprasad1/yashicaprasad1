CREATE TABLE public.company_profiles (
  symbol text PRIMARY KEY,
  sector text,
  industry text,
  market_cap numeric,
  pe_ratio numeric,
  dividend_yield numeric,
  description text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.company_profiles TO anon, authenticated;
GRANT ALL ON public.company_profiles TO service_role;
ALTER TABLE public.company_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are public" ON public.company_profiles FOR SELECT TO anon, authenticated USING (true);