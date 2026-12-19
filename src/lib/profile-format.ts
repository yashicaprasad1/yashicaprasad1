/** Formats a market cap in dollars as 5.04T / 642.7B / 812M. */
export function fmtMarketCap(v: number | null | undefined): string {
  if (v == null || !Number.isFinite(v) || v <= 0) return "—";
  if (v >= 1e12) return `${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9) return `${(v / 1e9).toFixed(1)}B`;
  return `${(v / 1e6).toFixed(0)}M`;
}

/** Percent return between the last close and the latest close on or before a cutoff date. */
export function returnSince(points: { date: string; close: number }[], cutoff: string): number {
  const last = points[points.length - 1];
  let base: { close: number } | undefined;
  for (const p of points) { if (p.date <= cutoff) base = p; else break; }
  if (!last || !base || !base.close) return NaN;
  return ((last.close - base.close) / base.close) * 100;
}
