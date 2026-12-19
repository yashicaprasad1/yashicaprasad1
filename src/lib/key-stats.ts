export interface LastEarnings { quarter: string; epsActual: number | null; epsEstimate: number | null; surprisePct: number | null }
export interface KeyStats {
  dayLow: number | null; dayHigh: number | null; yearLow: number | null; yearHigh: number | null;
  trailingPE: number | null; forwardPE: number | null; revenue: number | null;
  dividendRate: number | null; dividendYield: number | null;
  lastEarnings: LastEarnings | null; nextEarnings: string | null; nextEarningsEstimated: boolean;
  targetPrice: number | null; analysts: number | null;
}

/** Where a price sits between a low and a high, as 0–100; null when the range is unusable. */
export function rangePosition(low: number | null, high: number | null, price: number): number | null {
  if (low == null || high == null || !Number.isFinite(price) || high <= low) return null;
  return Math.min(100, Math.max(0, ((price - low) / (high - low)) * 100));
}

/** Percent gap from the current price to a target: positive is upside, negative is downside. */
export function upsidePct(target: number | null, price: number): number | null {
  if (target == null || !Number.isFinite(price) || price <= 0) return null;
  return ((target - price) / price) * 100;
}

/** Price as a percent of a high, e.g. 90.5 for a price 9.5% below it. */
export function pctOfHigh(high: number | null, price: number): number | null {
  if (high == null || high <= 0 || !Number.isFinite(price)) return null;
  return (price / high) * 100;
}
