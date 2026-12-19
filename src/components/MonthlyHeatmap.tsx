import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { calendarReturn, monthlySeasonality, type CurrentMonthlyCandle, type MonthlyCandle } from '@/lib/monthly';
import { formatFullDate, formatMonth } from '@/lib/date-format';
import { fmtPct, fmtPrice } from '@/lib/market-data';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MonthlyHeatmap({ candles, current }: { candles: MonthlyCandle[]; current: CurrentMonthlyCandle | null }) {
  const [selected, setSelected] = useState<MonthlyCandle | null>(null);
  const rows = current ? [...candles.filter(c => c.date.slice(0, 7) !== current.date.slice(0, 7)), current] : candles;
  const years = [...new Set(rows.map(c => c.date.slice(0, 4)))].sort().reverse().slice(0, 11);
  const selectedIsCurrent = selected != null && current != null && selected.date.slice(0, 7) === current.date.slice(0, 7);
  const summary = monthlySeasonality(candles.filter(c => years.includes(c.date.slice(0, 4))), current?.date.slice(0, 7) ?? null);
  const summaries = [...summary.months, summary.annual];
  const metrics = ['Win Rate', 'Up / Down', 'Avg Return'] as const;

  return <section aria-label="Monthly returns" className="mt-6 border-t border-border pt-6">
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-display text-xl font-semibold">Monthly returns</h2><span className="text-xs text-muted-foreground">Completed months + current month to date · Price return</span></div>
    {!rows.length ? <p className="text-sm text-muted-foreground">Monthly history not available.</p> : <>
      <p className="mb-3 text-xs text-muted-foreground">Summary uses completed months in the displayed years; unfinished months are excluded. Flat months count in Win Rate, but not Up / Down. Full Year uses complete years only.</p>
      <div className="overflow-x-auto"><table className="w-full min-w-[850px] border-separate border-spacing-1 font-mono text-xs"><thead><tr><th scope="col" className="p-2 text-left">Year</th>{MONTHS.map(m => <th scope="col" key={m} className="p-2 text-muted-foreground">{m}</th>)}<th scope="col">Full Year</th></tr></thead>
      <tbody aria-label="Historical seasonality summary">{metrics.map(metric => <tr key={metric}><th scope="row" className="whitespace-nowrap rounded-sm bg-muted p-2 text-left">{metric}</th>{summaries.map((s, i) => {
        const label = MONTHS[i] ?? 'Full Year';
        const winRate = s.winRate == null ? '—' : `${s.winRate.toFixed(1)}%`;
        const value = metric === 'Win Rate' ? winRate : metric === 'Up / Down' ? s.count ? `${s.up} / ${s.down}` : '—' : fmtPct(s.average ?? NaN);
        const color = metric === 'Win Rate' ? s.winRate == null ? 'text-muted-foreground' : s.winRate >= 60 ? 'text-gain' : s.winRate < 40 ? 'text-loss' : 'text-muted-foreground' : metric === 'Avg Return' && s.average != null ? s.average >= 0 ? 'text-gain' : 'text-loss' : 'text-muted-foreground';
        const description = `${label}: ${s.up} positive, ${s.down} negative, ${s.flat} flat out of ${s.count} completed ${i === 12 ? 'years' : 'months'} · Win Rate ${winRate} · Average Return ${fmtPct(s.average ?? NaN)}`;
        return <td key={label} className={`rounded-sm bg-muted/60 p-2 text-center ${color} ${metric === 'Avg Return' ? 'border-b border-border' : ''}`}><span tabIndex={0} title={description} aria-label={`${metric} · ${description}`} className="rounded-sm focus-visible:outline-2 focus-visible:outline-ring">{value}</span></td>;
      })}</tr>)}</tbody>
      <tbody>{years.map(year => <tr key={year}><th className="p-2 text-left">{year}</th>{MONTHS.map((month, i) => {
        const row = rows.find(c => c.date.startsWith(`${year}-${String(i + 1).padStart(2, '0')}`));
        const value = row?.changePct;
        const isCurrent = row != null && current != null && row.date.slice(0, 7) === current.date.slice(0, 7);
        const period = isCurrent ? ' month-to-date' : '';
        return <td key={month} className="p-0"><Button variant="ghost" aria-label={`${month} ${year}${period}: ${value == null ? 'unavailable' : fmtPct(value)}`} disabled={value == null} onClick={() => setSelected(row ?? null)} title={row ? `${formatMonth(row.date)}${isCurrent && current ? ` · Through ${formatFullDate(current.asOf)}` : ''} · Close $${fmtPrice(row.close)}` : 'Unavailable'} className={`h-10 w-full rounded-sm px-1 font-mono text-xs ${value == null ? 'bg-muted text-muted-foreground' : value >= 0 ? 'bg-gain/15 text-gain hover:bg-gain/25' : 'bg-loss/15 text-loss hover:bg-loss/25'}`}>{value == null ? '—' : fmtPct(value)}</Button></td>;
      })}<td className="p-2 text-right">{fmtPct(calendarReturn(rows, year) ?? NaN)}</td></tr>)}</tbody></table></div>
      <div aria-live="polite" className="mt-3 min-h-5 text-xs text-muted-foreground">{selected ? `${formatMonth(selected.date)}${selectedIsCurrent && current ? ` · Month to date through ${formatFullDate(current.asOf)}` : ' · Monthly close'} · Close $${fmtPrice(selected.close)} · Return ${fmtPct(selected.changePct ?? NaN)}` : current ? `Current month: ${formatMonth(current.date)} · Through ${formatFullDate(current.asOf)}` : `Latest completed month: ${candles.at(-1) ? formatMonth(candles.at(-1)!.date) : '—'}`}</div>
    </>}
  </section>;
}
