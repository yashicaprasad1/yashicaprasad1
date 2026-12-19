CREATE TABLE public.watchlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  symbol text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, symbol)
);
GRANT SELECT, INSERT, DELETE ON public.watchlist_items TO authenticated;
GRANT ALL ON public.watchlist_items TO service_role;
ALTER TABLE public.watchlist_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own watchlist" ON public.watchlist_items FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users add to own watchlist" ON public.watchlist_items FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users remove from own watchlist" ON public.watchlist_items FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);