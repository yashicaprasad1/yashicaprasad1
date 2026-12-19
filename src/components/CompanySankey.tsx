import { useState } from 'react';
import { useHydrated } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { getAnnualFinancials } from '@/lib/financials.functions';
import { annualRatios, financialFlow, financialMoney, type AnnualFinancial, type FinancialFlow } from '@/lib/financials';
import { formatFullDate } from '@/lib/date-format';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';

const color = (token: string) => `var(--${token === 'muted' ? 'muted-foreground' : token})`;
function FlowSvg({ flow, currency, compact = false, name }: { flow: FinancialFlow; currency: string; compact?: boolean; name: string }) {
  const width = compact ? 340 : 1000, height = compact ? 360 : 540, top = 55, bottom = 40, gap = 48, bar = 8;
  const columns = [...new Set(flow.nodes.map(n => n.column))].sort((a, b) => a - b);
  const maxSum = Math.max(...columns.map(c => flow.nodes.filter(n => n.column === c).reduce((s, n) => s + n.value, 0)), 1);
  const maxCount = Math.max(...columns.map(c => flow.nodes.filter(n => n.column === c).length), 1);
  const scale = Math.max(1, height - top - bottom - (maxCount - 1) * gap) / maxSum;
  const positions = new Map<string, { x: number; y: number; h: number }>();
  for (const [index, column] of columns.entries()) {
    let y = top;
    for (const node of flow.nodes.filter(n => n.column === column)) {
      const h = node.value * scale;
      positions.set(node.id, { x: 18 + index * (width - 44) / Math.max(1, columns.length - 1), y, h });
      y += h + gap;
    }
  }
  const sourceOffsets = new Map<string, number>(), targetOffsets = new Map<string, number>();
  return <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={name} className="block w-full text-foreground">
    <title>{name}</title>
    {flow.links.map((link, i) => {
      const source = positions.get(link.source), target = positions.get(link.target);
      if (!source || !target) return null;
      const h = link.value * scale, sy = source.y + (sourceOffsets.get(link.source) ?? 0), ty = target.y + (targetOffsets.get(link.target) ?? 0);
      sourceOffsets.set(link.source, (sourceOffsets.get(link.source) ?? 0) + h);
      targetOffsets.set(link.target, (targetOffsets.get(link.target) ?? 0) + h);
      const x = source.x + bar, tx = target.x, mid = (x + tx) / 2;
      const token = flow.nodes.find(n => n.id === link.target)?.color ?? 'primary';
      return <path key={i} d={`M${x},${sy} C${mid},${sy} ${mid},${ty} ${tx},${ty} L${tx},${ty + h} C${mid},${ty + h} ${mid},${sy + h} ${x},${sy + h} Z`} fill={color(token)} fillOpacity={0.22} stroke={color(token)} strokeOpacity={0.18} tabIndex={0}>
        <title>{`${flow.nodes.find(n => n.id === link.source)?.label} → ${flow.nodes.find(n => n.id === link.target)?.label}: ${new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(link.value)}`}</title>
      </path>;
    })}
    {flow.nodes.map(node => {
      const p = positions.get(node.id); if (!p) return null;
      const last = node.column === columns.at(-1), anchor = last ? 'end' : 'start', x = last ? p.x + bar : p.x;
      const labelLines = node.label.split(' ').reduce<string[]>((lines, word) => {
        const previous = lines.at(-1);
        if (previous && `${previous} ${word}`.length <= (compact ? 24 : 26)) lines[lines.length - 1] = `${previous} ${word}`;
        else lines.push(word);
        return lines;
      }, []);
      return <g key={node.id} tabIndex={0}>
        <title>{`${node.label}: ${new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(node.value)}`}</title>
        <rect x={p.x} y={p.y} width={bar} height={Math.max(p.h, 1)} rx={2} fill={color(node.color)} />
        <text x={x} y={p.y - 22 - (labelLines.length - 1) * 14} textAnchor={anchor} fill="currentColor" fontSize={compact ? 10 : 12} aria-label={node.label}>{labelLines.map((line, index) => <tspan key={index} x={x} dy={index ? 14 : 0}>{line}</tspan>)}</text>
        <text x={x} y={p.y - 6} textAnchor={anchor} fill={color(node.color)} fontSize={compact ? 11 : 13} fontFamily="var(--font-mono)">{financialMoney(node.value, currency)}</text>
      </g>;
    })}
  </svg>;
}
function MobileFlows({ flow, currency }: { flow: FinancialFlow; currency: string }) {
  return <div className="sm:hidden">
    {['Revenue to gross profit', 'Gross to operating profit', 'Operating to net income'].map((title, i) => {
      const links = flow.links.filter(l => flow.nodes.find(n => n.id === l.source)?.column === i);
      const ids = new Set(links.flatMap(l => [l.source, l.target]));
      const nodes = flow.nodes.filter(n => ids.has(n.id)).map(n => ({ ...n, value: Math.max(links.filter(l => l.source === n.id).reduce((s, l) => s + l.value, 0), links.filter(l => l.target === n.id).reduce((s, l) => s + l.value, 0)) }));
      return <div key={title} className="border-b border-border py-3 last:border-0"><h3 className="mb-2 text-xs font-semibold text-muted-foreground">{i + 1}. {title}</h3><FlowSvg flow={{ nodes, links, complete: true }} currency={currency} compact name={title} /></div>;
    })}
  </div>;
}
function AnnualView({ statement, previous }: { statement: AnnualFinancial; previous?: AnnualFinancial }) {
  const flow = financialFlow(statement), ratios = annualRatios(statement, previous);
  const metrics: [string, number | null, boolean][] = [
    ['Gross margin', ratios.grossMargin, true], ['Operating margin', ratios.operatingMargin, true], ['Net margin', ratios.netMargin, true], ['R&D / revenue', ratios.rdRevenue, true],
    ['ROE', ratios.roe, true], ['ROA', ratios.roa, true], ['Debt / equity', ratios.debtEquity, false], ['Current ratio', ratios.currentRatio, false],
  ];
  const lines: [string, number | null][] = [['Revenue', statement.total_revenue], ['Cost of revenue', statement.cost_of_revenue], ['Gross profit', statement.gross_profit], ['R&D', statement.research_development], ['SG&A', statement.selling_general_admin], ['Operating expenses', statement.operating_expenses], ['Operating profit', statement.operating_income], ['Interest', statement.interest_expense], ['Tax', statement.tax_provision], ['Other income / expense', statement.other_income_expense], ['Net income', statement.net_income]];
  return <>
    <p className="mt-3 text-xs text-muted-foreground">Fiscal year ended {formatFullDate(statement.end_date)} · {statement.currency} · Yahoo Finance</p>
    {flow.complete ? <>
      <div className="mt-6 hidden sm:block"><FlowSvg flow={flow} currency={statement.currency} name={`FY${statement.fiscal_year} income statement Sankey`} /></div>
      <MobileFlows flow={flow} currency={statement.currency} />
      <p className="text-xs leading-relaxed text-muted-foreground">Band widths represent amounts. Hover or focus for exact values. Other costs / income are reconciliation differences; derived operating costs are explicitly labeled. Losses and tax credits appear as inputs, never negative-width flows.</p>
    </> : <p role="status" className="my-5 rounded-md bg-muted p-4 text-sm text-muted-foreground">This annual statement is incomplete. Available figures and ratios are shown below; a balanced Sankey is unavailable.</p>}
    <details className="mt-4 text-sm"><summary className="cursor-pointer text-muted-foreground">Reported statement figures</summary><dl className="mt-3 grid grid-cols-1 gap-x-8 sm:grid-cols-2">{lines.map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 border-b border-border py-2"><dt className="text-muted-foreground">{label}</dt><dd className="font-mono text-xs" title={value === null ? 'Not reported' : `${statement.currency} ${value.toLocaleString('en-US')}`}>{financialMoney(value, statement.currency)}</dd></div>)}</dl></details>
    <h3 className="mb-3 mt-6 text-sm font-semibold">FY{statement.fiscal_year} · Annual profitability & health</h3>
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{metrics.map(([label, value, percent]) => <div key={label} className="rounded-md border border-border bg-background/50 p-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className={`mt-2 font-mono text-lg ${value !== null && value < 0 ? 'text-loss' : ''}`}>{value === null ? '—' : `${value.toFixed(2)}${percent ? '%' : '×'}`}</dd></div>)}</dl>
    <p className="mt-3 text-xs text-muted-foreground">ROE and ROA use average beginning/end-of-year equity and assets. Missing inputs or non-positive denominators show —. Debt/equity and current ratio use fiscal year-end balances.</p>
  </>;
}
export function CompanySankey({ symbol }: { symbol: string }) {
  const visible = useHydrated();
  const [selected, setSelected] = useState<number | null>(null);
  const query = useQuery({ queryKey: ['annual-financials', symbol], queryFn: () => getAnnualFinancials({ data: { symbol } }), enabled: visible, staleTime: 30 * 60_000, retry: false });
  const data = query.data, statement = data?.statements.find(row => row.fiscal_year === selected) ?? data?.statements[0];
  return <section aria-label="Annual financials" className="mt-6 min-w-0 rounded-lg border border-border bg-card p-4 sm:p-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="font-display text-xl font-semibold">Annual financials</h2><p className="mt-1 text-sm text-muted-foreground">Follow revenue through to profit, then explore key ratios.</p></div>
      {data && data.statements.length > 0 && <div role="group" aria-label="Fiscal year" className="flex flex-wrap gap-1">{data.statements.map(row => <Button key={row.fiscal_year} size="sm" variant={statement?.fiscal_year === row.fiscal_year ? 'default' : 'ghost'} aria-pressed={statement?.fiscal_year === row.fiscal_year} onClick={() => setSelected(row.fiscal_year)}>FY{row.fiscal_year}</Button>)}</div>}
    </div>
    {(!visible || query.isFetching && !data) && <p role="status" className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading reported annual financials…</p>}
    {(query.isError || data?.status === 'error') && <p role="status" className="mt-5 text-sm text-muted-foreground">Financial data is temporarily unavailable. Please try again later.</p>}
    {data?.status === 'stale' && <p role="status" className="mt-4 rounded-md bg-muted p-3 text-sm text-muted-foreground">The latest refresh could not load complete reports. Previously stored annual figures remain available.</p>}
    {data?.status === 'unavailable' && <p role="status" className="mt-5 text-sm text-muted-foreground">No annual financial statements are available from Yahoo Finance for {symbol}. No sample financials are shown.</p>}
    {statement && <AnnualView statement={statement} {...(data?.statements.find(row => row.fiscal_year === statement.fiscal_year - 1) ? { previous: data.statements.find(row => row.fiscal_year === statement.fiscal_year - 1)! } : {})} />}
    {data?.current && <div className="mt-6 border-t border-border pt-5"><h3 className="text-sm font-semibold">Current valuation · not historical FY ratios</h3><p className="mb-3 mt-1 text-xs text-muted-foreground">Provider snapshot {formatFullDate(data.current.asOf)} · trailing metrics, independent of selected year</p><dl className="grid grid-cols-3 gap-2">{[['P/E', data.current.pe], ['P/S', data.current.ps], ['EV / EBITDA', data.current.evEbitda]].map(([label, value]) => <div key={String(label)} className="rounded-md bg-muted/50 p-3"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-2 font-mono text-lg">{typeof value === 'number' ? `${value.toFixed(2)}×` : '—'}</dd></div>)}</dl></div>}
    {statement && <p className="mt-5 text-xs text-muted-foreground">Statements fetched {formatFullDate(statement.updated_at)}. Annual, not TTM. Not investment advice.</p>}
  </section>;
}
