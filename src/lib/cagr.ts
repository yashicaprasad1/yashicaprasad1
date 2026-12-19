import type { Candle } from "./candles";

export const CAGR_YEARS = [1, 2, 3, 5, 10] as const;
export type CagrYears = (typeof CAGR_YEARS)[number];
export type Cagr = Record<CagrYears, number | null>;
/** Completed years keyed "2016"…, plus cumulative "YTD" and "as_of". */
export type AnnualReturns = Record<string, number | string>;

const DAY = 24 * 60 * 60 * 1000;
const TOLERANCE_DAYS = 14;

/** Annualized return over a calendar lookback from the latest close; null without enough history. */
export function rollingCagr(points: Candle[], years: number): number | null {
  const last = points.at(-1);
  if (!last || last.close <= 0) return null;
  const end = new Date(`${last.date}T00:00:00Z`);
  const target = new Date(end);
  target.setUTCFullYear(target.getUTCFullYear() - years);
  const targetIso = target.toISOString().slice(0, 10);
  let base = points.filter((p) => p.date <= targetIso).at(-1);
  if (!base) {
    // Allow a first stored close slightly after the target (history begins a few days late).
    const first = points[0];
    if (first && (Date.parse(`${first.date}T00:00:00Z`) - target.getTime()) / DAY <= TOLERANCE_DAYS) base = first;
  }
  if (!base || base.close <= 0) return null;
  const days = (end.getTime() - Date.parse(`${base.date}T00:00:00Z`)) / DAY;
  if (days <= 0 || Math.abs(days - years * 365.25) > TOLERANCE_DAYS + 5) return null;
  return (Math.pow(last.close / base.close, 365.25 / days) - 1) * 100;
}

export function rollingCagrs(points: Candle[]): Cagr {
  return Object.fromEntries(CAGR_YEARS.map((y) => [y, rollingCagr(points, y)])) as Cagr;
}

const yearClose = (points: Candle[], year: number) => points.filter((p) => p.date.slice(0, 4) === String(year)).at(-1);

/**
 * Completed calendar years (prior year's last close → that year's last close) plus cumulative YTD.
 * Years already in `existing` are kept as stored; only YTD and as_of change.
 */
export function calendarReturns(points: Candle[], existing: AnnualReturns | null = null): AnnualReturns {
  const last = points.at(-1);
  const out: AnnualReturns = {};
  for (const [k, v] of Object.entries(existing ?? {})) if (/^\d{4}$/.test(k) && typeof v === "number") out[k] = v;
  if (!last) return out;
  const currentYear = Number(last.date.slice(0, 4));
  const firstYear = Number(points[0]?.date.slice(0, 4) ?? currentYear);
  for (let y = firstYear + 1; y < currentYear; y++) {
    if (out[String(y)] !== undefined) continue;
    const prev = yearClose(points, y - 1);
    const cur = yearClose(points, y);
    if (prev && cur && prev.close > 0) out[String(y)] = round((cur.close / prev.close - 1) * 100);
  }
  const prev = yearClose(points, currentYear - 1);
  if (prev && prev.close > 0) out["YTD"] = round((last.close / prev.close - 1) * 100);
  out["as_of"] = last.date;
  return out;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Sorted completed-year keys present across the given annual return maps. */
export function annualYears(maps: (AnnualReturns | null | undefined)[]): string[] {
  return [...new Set(maps.flatMap((m) => Object.keys(m ?? {}).filter((k) => /^\d{4}$/.test(k))))].sort();
}

/** Asset-page display order: cumulative YTD first, then completed years newest first. */
export function annualDisplayKeys(annual: AnnualReturns | null | undefined): string[] {
  const keys = annualYears([annual]).reverse();
  return annualValue(annual, "YTD") !== null ? ["YTD", ...keys] : keys;
}

export const annualValue = (m: AnnualReturns | null | undefined, key: string): number | null => {
  const v = m?.[key];
  return typeof v === "number" ? v : null;
};
