CREATE TABLE public.saved_comparisons (
 user_id uuid PRIMARY KEY DEFAULT auth.uid(),
 symbols text[] NOT NULL,
 range text NOT NULL DEFAULT '1Y',
 updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT comparison_size CHECK (cardinality(symbols) BETWEEN 2 AND 6),
 CONSTRAINT comparison_range CHECK (range IN ('1D','1W','1M','3M','6M','YTD','1Y','3Y','5Y','10Y','All'))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_comparisons TO authenticated;
GRANT ALL ON public.saved_comparisons TO service_role;
ALTER TABLE public.saved_comparisons ENABLE ROW LEVEL SECURITY;
CREATE POLICY comparison_select ON public.saved_comparisons FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY comparison_insert ON public.saved_comparisons FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY comparison_update ON public.saved_comparisons FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY comparison_delete ON public.saved_comparisons FOR DELETE TO authenticated USING (user_id = (select auth.uid()));