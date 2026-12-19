- Rolling CAGR (1/2/3/5/10Y) and calendar-year returns are pure helpers in src/lib/cagr.ts, stored on company_profiles (annual_returns JSONB keeps completed years, only YTD/as_of change) by the cron-authenticated compute-cagr route in weekly Friday batches of ten; why: long-horizon figures change slowly and completed years must never be rewritten.
<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->
- Market data lives in src/lib/market-data.ts as static sample data with a seeded, deterministic price history; why: SSR must not use Math.random at module scope.
- Real daily prices live in daily_candles (public read, service-role write), loaded from Yahoo chart API by POST /api/public/jobs/ingest-candles (cron-auth); Nasdaq 100 and DOW30 memberships live in src/lib/constituents.ts, S&P 500 in src/lib/sp500.ts, ETFs over $10B in src/lib/etfs.ts, mutual funds over $10B (one primary share class per fund) in src/lib/funds.ts (fund rows in company_profiles use aum/expense_ratio/fund_family, sector = category; news ticker detection uses stocks only to avoid word-like ETF symbols) (Yahoo hyphen symbols, e.g. BRK-B) and chart from stored prices; market tabs paginate 25 rows with URL search state and load latest closes for visible rows only; why: bounded reads and shareable list state.
- Watchlist is stored per user in the watchlist_items table (RLS: owner only), read/written from the browser client via src/hooks/use-watchlist.ts; why: simple owner-scoped CRUD needs no server function.
- investingUS uses owner-only paper account/position/order tables and authenticated server functions calling transactional SQL ledger functions; orders fill from latest stored closes and pending limit buys reserve cash; why: balances and fills must stay atomic and private.
- Stock comparison: public /compare, selection/range in URL search, cached stored reads in src/lib/stock-comparison.ts, return helpers in src/lib/compare.ts; why: real figures, explicit missing history.
- Comparison defaults resolve after hydration in use-saved-comparison: URL first, then owner-scoped saved_comparisons, watchlists, market-cap leaders; browser copies are account-scoped; why: shareable links, no hydration mismatch, private preferences.
- Theme: ThemeProvider, browser storage, semantic tokens; signed-in headers reuse UserThemeControl.
- Index quotes use a public server function with bounded Yahoo fetches and a shared polling query; why: provider access stays server-side, with timestamps and explicit sample fallback instead of claiming guaranteed real-time data.

- Company fundamentals live in company_profiles (public read, service write), refreshed with Yahoo sessions in weekday alphabetical batches of at most ten via the candle job (refreshProfiles); why: persistent details with timestamps and explicit missing values.
- Monthly prices live in monthly_candles (public read, service write); cron-auth ingest-monthly fetches Yahoo monthly bars and first-trading dates, skips incomplete months, keeps prior rows, and stores monthly_drawdowns in the same run; why: risk summaries stay consistent with settled bars.
- Daily-window drawdowns and monthly historical episodes use separate pure helpers in monthly.ts; episode durations count monthly intervals and the active episode is separate from the five worst recovered episodes; why: avoid conflating daily-window risk with stored long-horizon monthly risk.
- Monthly seasonality uses pure helpers in monthly.ts and the heatmap's displayed years; why: keep completed-only monthly and full-year statistics testable and aligned with the visible history.
- News: public /news blends Yahoo per-ticker RSS with publisher RSS (PUBLISHER_FEEDS, tickers detected in text) via a server function with a 5-minute memory cache; tab in URL search; why: no API key, bounded calls.
- Video feeds try YouTube Atom then channel-page JSON, keep at most 30 entries per allowlisted channel in video_channel_cache (public read, service write) for ten minutes, and keep stale listings on failed refreshes; why: survive outages and worker restarts. Channel-page dates are approximate or unavailable.
- News, asset and comparison media share VideoFeedStatus (retry; source failure vs no matches); /videos redirects to /news with Videos selected; why: outages reported honestly.

- Media categories and category symbol unions live in news.ts; All fetches with bounded concurrency and merges without duplicates, while Macro/Crypto use explicit topic filters; why: keep articles and videos aligned without an unbounded provider fan-out.
- Asset and comparison pages share RelatedMedia in AssetNews.tsx; only single assets use a labeled sector fallback, and all format controls default to Videos; why: comparison content stays tied to selected stocks.
- Presentation-only selections use use-remembered-selection after hydration, account-scoped per News/asset/Compare, URL choices first; why: no leaks between accounts, shared links win.

- Annual financials use public-read company_financials and on-demand Yahoo annual fields joined by fiscal date; Dow ingestion is cron-authenticated and limited to three batches of ten for bounded writes.
- CompanySankey keeps dated valuations apart from fiscal ratios and labels loss flows; why: no misleading periods.
- Ticker: pausable marquee; movers: Yahoo day screeners filtered to tracked stocks until closes are stored, else get_top_movers; 15-min market-hours refetch; All sorts by get_market_ytd, others get_market_sizes.
- Markets rows: getLiveQuotes for the visible 25 only; withLiveQuote ignores quotes not from today's NY session; why: bounded calls.
- Markets sort/dir in URL search (marketSort); tab/page/sort links pass resetScroll false.
- Sign-in is Google only (managed broker); use-holdings reads own paper_positions under RLS.
- Roles: public.user_roles + has_role(); seeded admins via auth.users insert trigger.
- /admin: has_role beforeLoad under _authenticated; admin server functions re-check the role before service-role work; why: guards only hide pages.
- Key statistics: getKeyStats (Yahoo quoteSummary, hourly memory cache, null fallback), never stored.
