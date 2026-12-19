CREATE TABLE public.daily_candles (
  symbol text NOT NULL,
  date date NOT NULL,
  open numeric(14,4) NOT NULL,
  high numeric(14,4) NOT NULL,
  low numeric(14,4) NOT NULL,
  close numeric(14,4) NOT NULL,
  adj_close numeric(14,4) NOT NULL,
  volume bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (symbol, date)
);
GRANT SELECT ON public.daily_candles TO anon, authenticated;
GRANT ALL ON public.daily_candles TO service_role;
ALTER TABLE public.daily_candles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Prices are public" ON public.daily_candles FOR SELECT TO anon, authenticated USING (true);