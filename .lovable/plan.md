# Real 10-year price history for the Nasdaq 100

## Goal
Replace the made-up price charts with real daily prices (last 10 years) for every Nasdaq 100 company, stored in YashFin's own database so charts load fast and keep working even if the outside source is down.

## What you will see
- Every Nasdaq 100 company appears in the markets table (today the table has 18 sample symbols).
- Symbol pages get two new chart ranges, **5Y** and **10Y**, next to 1M, 3M, 6M and 1Y, all drawn from real closing prices.
- "Over this period" change, YTD and 1-year return are calculated from real prices.
- The Compare page plots real % performance and gains 5Y and 10Y ranges.
- The small 60-day lines in the table and watchlist use real prices.
- A "Data as of <date>" label replaces "Sample data · delayed" for symbols with real history.
- ETFs and funds that are not in the Nasdaq 100 (SPY, BND, VFIAX…) keep their sample charts, labelled as sample, unless you want them loaded too (see Optional ideas).

## Steps, in small batches
Each batch ends with a check before the next one starts.

**Batch 1 — NVDA only (proof of concept)**
1. Create the daily prices table.
2. Build the loader and load 10 years of NVDA prices.
3. Switch the NVDA page chart to real prices and add 5Y and 10Y ranges.
4. Check: row count and date range for NVDA, and the NVDA 10Y chart in the browser.

**Batch 2 — the 7 stocks already in the app's list that matter most (AAPL, MSFT, NVDA, AMZN, plus GOOGL, META, TSLA)**
1. Add these symbols to the app and load their history.
2. Switch every symbol page, the markets table's small 60-day lines and the watchlist to real prices where available, sample elsewhere.
3. Check: each symbol page and the markets table.

**Batch 3 — Compare page**
1. Compare plots real % performance and gains 5Y and 10Y ranges.
2. Check: comparing three real symbols over 10Y.

**Batch 4 — the rest of the Nasdaq 100, about 25 symbols at a time**
1. Add the full Nasdaq 100 list in four groups, loading and checking each group before the next.
2. Check: every symbol has about 10 years of rows; markets table shows all of them.

**Batch 5 — daily top-up**
1. Scheduled job once a day after US market close (1 run per day) adds the newest day for each symbol.
2. Check: run it once by hand and confirm a new day appears.

## Things to know
- Yahoo's feed is free but unofficial: it can change or block requests without notice. If it fails, charts show the last stored prices; the daily top-up just retries next day.
- Prices are for personal/demo use; Yahoo's terms don't allow commercial redistribution. A paid provider (e.g. Financial Modeling Prep) can be swapped in later without changing the screens.
- Figures Yahoo's chart feed doesn't give (P/E, market cap, dividend yield, expense ratio) stay as sample values for now and are labelled so.

## Technical details
```text
Yahoo chart API ──> server route /api/public/ingest-candles (secret-protected)
        │                     │ upsert batches of 1,000
        ▼                     ▼
  pg_cron daily ───────> public.daily_candles (symbol, date) PK
                               │
         createServerFn getCandles(symbol, from) ──> asset page / compare / sparklines
```
- Table `daily_candles(symbol text, date date, open, high, low, close, adj_close numeric, volume bigint, primary key(symbol,date))`; GRANT SELECT to anon, authenticated; ALL to service_role; RLS with a public read policy, no write policies.
- Ingestion: `query1.finance.yahoo.com/v8/finance/chart/{SYM}?range=10y&interval=1d`, batches of 5 symbols, server-side admin client, header-secret check on the route; backfill triggered once by the agent.
- Cron: `pg_cron` + `pg_net` calling the ingest route with `range=5d` at 22:30 UTC on weekdays.
- `src/lib/market-data.ts` keeps sample data as fallback; new `src/lib/nasdaq100.ts` holds the constituent list; `src/lib/compare.ts` helpers take candle arrays instead of generating them; RANGES gains 5Y (1260) and 10Y (2520).
- Sparklines get 60-day closes from one batched query for the visible symbols.
- AGENTS.md rule and the "sample data" memory updated to reflect real history.

## Optional ideas
- Also load 10-year history for the ETFs and funds already in the app (SPY, QQQ, VTI, BND, GLD, VFIAX, etc.).
- Candlestick view and volume bars on symbol pages.
- Live fundamentals (P/E, market cap) from a paid provider.
