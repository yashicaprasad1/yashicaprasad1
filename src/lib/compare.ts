import { priceHistory, type Asset } from "@/lib/market-data";
import type { Candle } from "./candles";

export const RANGES = {
  "1D": 1,
  "1W": 5,
  "1M": 21,
  "3M": 63,
  "6M": 126,
  YTD: 0,
  "1Y": 252,
  "3Y": 756,
  "5Y": 1260,
  "10Y": 2520,
  All: -1,
} as const;
export type RangeKey = keyof typeof RANGES;
export const MIN_COMPARE = 2;
export const MAX_COMPARE = 6;

/** One row per day: { day, [symbol]: % change from the first day }. */
export function normalizeSeries(assets: Asset[], days: number): Record<string, number>[] {
  const rows: Record<string, number>[] = [];
  for (const a of assets) {
    const h = priceHistory(a, days);
    const base = h[0]?.price ?? a.price;
    h.forEach((p, i) => {
      const row = (rows[i] ??= { day: p.day });
      row[a.symbol] = Math.round((p.price / base - 1) * 100 * 100) / 100;
    });
  }
  return rows;
}

/** Index of the best defined value, or -1 when fewer than two values exist. */
export function bestIndex(values: (number | undefined)[], higherIsBetter: boolean): number {
  let best = -1;
  let count = 0;
  values.forEach((v, i) => {
    if (v === undefined || !Number.isFinite(v)) return;
    count++;
    const cur = best === -1 ? undefined : values[best];
    if (cur === undefined || (higherIsBetter ? v > cur : v < cur)) best = i;
  });
  return count >= 2 ? best : -1;
}

/** Calendar cutoffs are relative to the saved closing date, never today's clock. */
export function periodCutoff(date: string, range: RangeKey): string {
  if (range === "All") return "";
  if (range === "YTD") return `${Number(date.slice(0, 4)) - 1}-12-31`;
  const d = new Date(`${date}T00:00:00Z`);
  if (range === "1D") d.setUTCDate(d.getUTCDate() - 1);
  else if (range === "1W") d.setUTCDate(d.getUTCDate() - 7);
  else {
    const months = range.endsWith("M")
      ? Number(range.slice(0, -1))
      : Number(range.slice(0, -1)) * 12;
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - months);
    const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, end));
  }
  return d.toISOString().slice(0, 10);
}

export function periodReturn(points: Candle[], range: RangeKey): number {
  const last = points.at(-1);
  if (!last) return NaN;
  const cutoff = periodCutoff(last.date, range);
  const base = range === "All" ? points[0] : points.filter((p) => p.date <= cutoff).at(-1);
  if (!base || base.close <= 0 || base.date === last.date) return NaN;
  return (last.close / base.close - 1) * 100;
}

/** Shared dates and baseline; missing full-period history is not synthesized. */
export function normalizeStoredSeries(
  series: { symbol: string; points: Candle[] }[],
  range: RangeKey,
): { date: string; [key: string]: string | number }[] {
  const ends = series.map((s) => s.points.at(-1)?.date).filter((d): d is string => Boolean(d));
  if (!ends.length) return [];
  const end = ends.sort()[0];
  if (!end) return [];
  const starts = series
    .map((s) => s.points[0]?.date)
    .filter((d): d is string => Boolean(d))
    .sort();
  const cutoff = range === "All" ? (starts.at(-1) ?? end) : periodCutoff(end, range);
  const rows = new Map<string, { date: string; [key: string]: string | number }>();
  for (const s of series) {
    const base = s.points.filter((p) => p.date <= cutoff).at(-1);
    if (!base || base.close <= 0) continue;
    for (const p of s.points) {
      if (p.date < base.date || p.date > end) continue;
      const row = rows.get(p.date) ?? { date: p.date };
      row[s.symbol] = (p.close / base.close - 1) * 100;
      rows.set(p.date, row);
    }
  }
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date));
}
