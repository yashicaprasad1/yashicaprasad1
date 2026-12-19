import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Candle } from '@/lib/candles';
import { underwater, type DrawdownEpisode } from '@/lib/monthly';
import { formatFullDate, formatMonth } from '@/lib/date-format';
import { fmtPct, fmtPrice } from '@/lib/market-data';

export function UnderwaterPanel({ points, range, episodes, activeEpisode, asOf }: { points: Candle[]; range: string; episodes: DrawdownEpisode[]; activeEpisode: DrawdownEpisode | null; asOf: string | null }) {
  const data = underwater(points);
  const max = data.length ? Math.min(...data.map(p => p.drawdown)) : NaN;
  const current = data.at(-1)?.drawdown ?? NaN;
  const list = [...episodes.map(e => ({ ...e, status: 'Recovered' })), ...(activeEpisode ? [{ ...activeEpisode, status: 'Active' }] : [])];
  return <section aria-label="Drawdown underwater" className="mt-6 rounded-lg border border-border bg-card p-5">
    <div className="flex flex-wrap justify-between gap-3"><h2 className="font-display text-xl font-semibold">Drawdown (Underwater)</h2><span className="font-mono text-xs text-muted-foreground">{range} · Daily closes · Window peak</span></div>
    <dl className="my-4 flex flex-wrap gap-x-8 gap-y-2 text-sm"><div><dt className="text-muted-foreground">Window max drawdown</dt><dd className="font-mono text-loss">{fmtPct(max)}</dd></div><div><dt className="text-muted-foreground">Current drawdown</dt><dd className="font-mono">{fmtPct(current)}</dd></div></dl>
    {!points.length ? <p className="py-8 text-sm text-muted-foreground">Stored daily history not available.</p> : <div className="h-56" aria-label="Daily drawdown chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
      <XAxis dataKey="date" minTickGap={60} tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} tickFormatter={d => formatMonth(String(d))} axisLine={false} tickLine={false} />
      <YAxis orientation="right" domain={['dataMin', 0]} width={55} tickFormatter={n => `${Number(n).toFixed(0)}%`} tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }} axisLine={false} tickLine={false} />
      <ReferenceLine y={0} stroke="var(--border)" />
      <Tooltip contentStyle={{ background: 'var(--popover)', border: '1px solid var(--border)', borderRadius: 6 }} content={({ active, payload }) => {
        const row = payload?.[0]?.payload as (typeof data)[number] | undefined;
        return active && row ? <div className="rounded border border-border bg-popover p-3 font-mono text-xs"><p>{formatFullDate(row.date)}</p><p>Close ${fmtPrice(row.close)}</p><p>Peak ${fmtPrice(row.peak)}</p><p className="text-loss">Drawdown {fmtPct(row.drawdown)}</p></div> : null;
      }} /><Area type="linear" dataKey="drawdown" stroke="var(--loss)" fill="var(--loss)" fillOpacity={0.18} isAnimationActive={false} />
    </AreaChart></ResponsiveContainer></div>}
    <div className="mt-6 border-t border-border pt-4"><h3 className="font-display font-semibold">Historical drawdown episodes</h3><p className="mt-1 text-xs text-muted-foreground">Top 5 recovered episodes + current active period · Monthly closes · {asOf ? `As of ${formatMonth(asOf)}` : 'Not yet available'}</p>
    {list.length ? <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="text-muted-foreground"><tr>{['Status', 'Start (peak)', 'End (trough)', 'Length', 'Recovery by', 'Recovery time', 'Underwater period', 'Drawdown'].map(h => <th key={h} className="border-b border-border px-2 py-3 font-medium">{h}</th>)}</tr></thead><tbody>{list.map((e, i) => <tr key={`${e.start}-${i}`} className="font-mono"><td className="px-2 py-3">{e.status}</td><td className="px-2">{formatMonth(e.start)}</td><td className="px-2">{formatMonth(e.end)}</td><td className="px-2">{e.length} mo</td><td className="px-2">{e.recoveryBy ? formatMonth(e.recoveryBy) : 'Pending'}</td><td className="px-2">{e.recoveryTime == null ? '—' : `${e.recoveryTime} mo`}</td><td className="px-2">{e.underwaterPeriod} mo{e.status === 'Active' ? '+' : ''}</td><td className="px-2 text-loss">{fmtPct(e.drawdown)}</td></tr>)}</tbody></table></div> : <p className="mt-4 text-sm text-muted-foreground">{asOf ? 'No monthly drawdown episodes in this history.' : 'Monthly episode history not available.'}</p>}
    <p className="mt-3 text-xs text-muted-foreground">Length: peak to trough. Recovery time: trough to recovery. Underwater period: peak to recovery, or latest completed month.</p>
    </div>
  </section>;
}
