import { DOW30_SYMBOLS, NASDAQ100_SYMBOLS } from "./constituents";
import { SP500_SYMBOLS } from "./sp500";
import { ETF_SYMBOLS } from "./etfs";
import { FUND_SYMBOLS } from "./funds";

/** Symbols whose charts use real stored daily prices instead of sample data. */
export const STOCK_SYMBOLS = [...new Set([...NASDAQ100_SYMBOLS, ...DOW30_SYMBOLS, ...SP500_SYMBOLS])];
export const REAL_HISTORY_SYMBOLS = [...new Set([...STOCK_SYMBOLS, ...ETF_SYMBOLS, ...FUND_SYMBOLS])];
export const hasRealHistory = (symbol: string) => (REAL_HISTORY_SYMBOLS as readonly string[]).includes(symbol.toUpperCase());

export interface Candle { date: string; close: number }

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000;

/** Last `days` trading days (plus the starting point), and the % change across them. */
export function sliceRange(candles: Candle[], days: number): { points: Candle[]; change: number } {
  const points = candles.slice(-(days + 1));
  const first = points[0]?.close;
  const last = points[points.length - 1]?.close;
  const change = first && last ? ((last - first) / first) * 100 : 0;
  return { points, change };
}

/** Annualized compound growth rate (%) across a candle slice spanning more than 1 year. */
export function calculateCagr(points: Candle[]): number | null {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || first.close <= 0 || last.close <= 0) return null;
  const startMs = Date.parse(`${first.date}T00:00:00Z`);
  const endMs = Date.parse(`${last.date}T00:00:00Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
  const years = (endMs - startMs) / MS_PER_YEAR;
  if (years <= 1) return null;
  return (Math.pow(last.close / first.close, 1 / years) - 1) * 100;
}
