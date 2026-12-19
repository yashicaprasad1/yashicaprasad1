# Watchlist comparison view

## What you'll get
- A **Compare** button on the watchlist page that opens a new comparison page.
- At the top, chips for every saved symbol. Tap a chip to add it to or remove it from the comparison. The first 4 saved symbols start selected, and you can compare 2 to 6 at a time.
- **Performance chart:** one line per selected symbol showing % change over the chosen range (1M / 3M / 6M / 1Y). Each line has its own colour, so funds and stocks can be compared fairly.
- **Key figures table:** one column per symbol, one row per figure: price, today, YTD, 1-year, dividend yield, P/E, expense ratio, size, type and sector. The best value in each performance row is highlighted.
- The selected symbols and range are kept in the page address, so you can bookmark a comparison or share the link.
- If you have fewer than 2 saved symbols, the page tells you so and links back to the markets page.

## Technical details
- New route `src/routes/_authenticated/compare.tsx` (signed-in only, like the watchlist page). Search params `symbols` (comma list) and `range`, validated; defaults come from the watchlist.
- Chart: recharts LineChart built from `priceHistory(asset, days)` turned into % change from the first point and merged by `day`.
- New pure helper `src/lib/compare.ts`: `normalizeSeries(assets, days)` and `bestIndex(values, higherIsBetter)` (lower is better for expense ratio and P/E). Unit tests in `src/test/compare.test.ts`.
- Watchlist page: add a "Compare" link next to Export CSV, disabled when fewer than 2 symbols are saved.
- No database changes; uses the existing watchlist and sample data.
