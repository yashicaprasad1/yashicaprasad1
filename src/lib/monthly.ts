import type { Candle } from './candles';

export const STARTER_ETFS = ['SPY', 'VOO', 'IVV', 'VTI', 'QQQ', 'VEA', 'IEFA', 'BND', 'AGG', 'GLD'];
export interface MonthlyCandle extends Candle { changePct: number | null }
export interface CurrentMonthlyCandle extends MonthlyCandle { asOf: string }
export function returnSummary(values: (number | null)[]) {
  const valid = values.filter((v): v is number => v != null && Number.isFinite(v));
  const up = valid.filter(v => v > 0).length;
  const down = valid.filter(v => v < 0).length;
  return { up, down, flat: valid.length - up - down, count: valid.length,
    winRate: valid.length ? up / valid.length * 100 : null,
    average: valid.length ? valid.reduce((sum, v) => sum + v, 0) / valid.length : null };
}
/** Use completed months only; annual statistics require a complete calendar year. */
export function monthlySeasonality(candles: MonthlyCandle[], currentMonth: string | null = null) {
  const completed = candles.filter(c => currentMonth == null || c.date.slice(0, 7) < currentMonth);
  const years = [...new Set(completed.map(c => c.date.slice(0, 4)))];
  return {
    months: Array.from({ length: 12 }, (_, i) => returnSummary(completed.filter(c => Number(c.date.slice(5, 7)) === i + 1).map(c => c.changePct))),
    annual: returnSummary(years.map(year => calendarReturn(completed, year))),
  };
}
export interface DrawdownEpisode {
  start: string; end: string; length: number; recoveryBy: string | null;
  recoveryTime: number | null; underwaterPeriod: number; drawdown: number;
}
export function underwater(points: Candle[]) {
  let peak = 0;
  return points.map(p => {
    peak = Math.max(peak, p.close);
    return { ...p, peak, drawdown: peak > 0 ? (p.close / peak - 1) * 100 : 0 };
  });
}
/** Current MTD return uses the previous completed monthly close and the latest stored daily close. */
export function currentMonthCandle(monthly: MonthlyCandle[], daily: Candle[]): CurrentMonthlyCandle | null {
  const latest = daily.at(-1);
  if (!latest || latest.close <= 0) return null;
  const month = latest.date.slice(0, 7);
  if (monthly.some(row => row.date.slice(0, 7) === month)) return null;
  const previous = monthly.filter(row => row.date.slice(0, 7) < month).at(-1);
  const first = daily.find(row => row.date.slice(0, 7) === month);
  if (!previous || previous.close <= 0 || !first) return null;
  return {
    date: first.date,
    close: latest.close,
    changePct: (latest.close / previous.close - 1) * 100,
    asOf: latest.date,
  };
}
/** Length, recovery time and underwater period count monthly intervals, not calendar days. */
export function monthlyEpisodes(points: Candle[]) {
  const completed: DrawdownEpisode[] = [];
  let peakIndex = 0;
  let troughIndex = 0;
  let active = false;
  for (let i = 1; i < points.length; i++) {
    const point = points[i], peak = points[peakIndex], trough = points[troughIndex];
    if (!point || !peak || !trough) continue;
    if (point.close >= peak.close) {
      if (active) completed.push({ start: peak.date, end: trough.date, length: troughIndex - peakIndex,
        recoveryBy: point.date, recoveryTime: i - troughIndex, underwaterPeriod: i - peakIndex,
        drawdown: (trough.close / peak.close - 1) * 100 });
      peakIndex = i; troughIndex = i; active = false;
    } else {
      active = true;
      if (point.close < trough.close) troughIndex = i;
    }
  }
  const peak = points[peakIndex], trough = points[troughIndex];
  const activeEpisode: DrawdownEpisode | null = active && peak && trough ? {
    start: peak.date, end: trough.date, length: troughIndex - peakIndex, recoveryBy: null,
    recoveryTime: null, underwaterPeriod: points.length - 1 - peakIndex,
    drawdown: (trough.close / peak.close - 1) * 100,
  } : null;
  return { episodes: completed.sort((a,b) => a.drawdown - b.drawdown).slice(0,5), activeEpisode };
}
export function calendarReturn(rows: MonthlyCandle[], year: string): number | null {
  const months = rows.filter(r => r.date.startsWith(year));
  if (months.length !== 12 || months.some(m => m.changePct == null)) return null;
  return (months.reduce((v,m) => v * (1 + (m.changePct ?? 0)/100), 1) - 1) * 100;
}
export function completedMonthlyRows<T extends { date: string; close: number }>(rows: T[], asOf: string) {
  return rows.filter(r => r.date.slice(0,7) < asOf.slice(0,7)).map((r,i) => ({
    ...r, change_pct: i > 0 && rows[i-1]?.close ? (r.close / (rows[i-1]?.close ?? r.close) - 1) * 100 : null,
  }));
}
