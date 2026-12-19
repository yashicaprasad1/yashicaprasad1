CREATE TABLE public.company_financials (
 symbol text NOT NULL, fiscal_year integer NOT NULL, end_date date NOT NULL, currency text NOT NULL,
 total_revenue numeric, cost_of_revenue numeric, gross_profit numeric, research_development numeric,
 selling_general_admin numeric, operating_expenses numeric, operating_income numeric, interest_expense numeric,
 tax_provision numeric, other_income_expense numeric, net_income numeric,
 total_assets numeric, stockholders_equity numeric, total_debt numeric, current_assets numeric, current_liabilities numeric,
 source text NOT NULL DEFAULT 'Yahoo Finance', updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (symbol, fiscal_year)
);
GRANT SELECT ON public.company_financials TO anon, authenticated;
GRANT ALL ON public.company_financials TO service_role;
ALTER TABLE public.company_financials ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Annual financials are public" ON public.company_financials FOR SELECT TO anon, authenticated USING (true);
ALTER TABLE public.company_profiles ADD COLUMN financial_ratios jsonb, ADD COLUMN financials_checked_at timestamptz;
COMMENT ON COLUMN public.company_profiles.financial_ratios IS 'Current provider valuation ratios with as_of timestamp; not historical fiscal-year valuation.';
COMMENT ON COLUMN public.company_profiles.financials_checked_at IS 'Last annual-financials lookup; bounds on-demand refreshes, including unavailable reports.';