import { DOW30_SYMBOLS } from './constituents';
import { getAsset } from './market-data';

export const FINANCIAL_FIELDS = {
  total_revenue: 'TotalRevenue', cost_of_revenue: 'CostOfRevenue', gross_profit: 'GrossProfit',
  research_development: 'ResearchAndDevelopment', selling_general_admin: 'SellingGeneralAndAdministration',
  operating_expenses: 'OperatingExpense', operating_income: 'OperatingIncome', interest_expense: 'InterestExpense',
  tax_provision: 'TaxProvision', other_income_expense: 'OtherIncomeExpense', net_income: 'NetIncome',
  total_assets: 'TotalAssets', stockholders_equity: 'StockholdersEquity', total_debt: 'TotalDebt',
  current_assets: 'CurrentAssets', current_liabilities: 'CurrentLiabilities',
} as const;
export type FinancialField = keyof typeof FINANCIAL_FIELDS;
export type AnnualFinancial = Record<FinancialField, number | null> & {
  symbol: string; fiscal_year: number; end_date: string; currency: string; source: string; updated_at: string;
};
export interface CurrentRatios { pe: number | null; ps: number | null; evEbitda: number | null; asOf: string }
export interface FinancialResult { statements: AnnualFinancial[]; current: CurrentRatios | null; status: 'ready' | 'unavailable' | 'error' | 'stale' }
export const eligibleFinancialSymbol = (symbol: string) => getAsset(symbol)?.type === 'stock';
export const financialBatch = (batch: number) => [...DOW30_SYMBOLS].slice((batch - 1) * 10, batch * 10);
export const finiteNumber = (value: unknown): number | null => typeof value === 'number' && Number.isFinite(value) ? value : null;
/** Yahoo uses zero placeholders for non-applicable cost/gross-profit fields in financial-company statements. */
function applicableFinancials(row: AnnualFinancial): AnnualFinancial {
  return (row.total_revenue ?? 0) > 0 && row.cost_of_revenue === 0 && row.gross_profit === 0 && row.operating_income === null
    ? { ...row, cost_of_revenue: null, gross_profit: null } : row;
}
/** Partial refreshes cannot erase previously reported line items or older annual years. */
export function mergeAnnualFinancials(fresh: AnnualFinancial[], stored: AnnualFinancial[]) {
  const merged = fresh.map(row => {
    const old = stored.find(previous => previous.fiscal_year === row.fiscal_year && previous.end_date === row.end_date && previous.currency === row.currency);
    return old ? { ...row, ...Object.fromEntries(Object.keys(FINANCIAL_FIELDS).map(field => [field, row[field as FinancialField] ?? old[field as FinancialField]])) } as AnnualFinancial : row;
  });
  return [...merged, ...stored.filter(old => !fresh.some(row => row.fiscal_year === old.fiscal_year))].map(applicableFinancials).sort((a, b) => b.fiscal_year - a.fiscal_year).slice(0, 4);
}
export const ratio = (numerator: number | null, denominator: number | null, percent = false) => numerator !== null && denominator !== null && denominator > 0 ? numerator / denominator * (percent ? 100 : 1) : null;
export function annualRatios(row: AnnualFinancial, previous?: AnnualFinancial) {
  const prior = previous && previous.fiscal_year === row.fiscal_year - 1 ? previous : undefined;
  const average = (field: FinancialField) => prior?.[field] !== null && prior?.[field] !== undefined && row[field] !== null ? (prior[field]! + row[field]!) / 2 : null;
  return {
    grossMargin: ratio(row.gross_profit, row.total_revenue, true), operatingMargin: ratio(row.operating_income, row.total_revenue, true),
    netMargin: ratio(row.net_income, row.total_revenue, true), rdRevenue: ratio(row.research_development, row.total_revenue, true),
    roe: ratio(row.net_income, average('stockholders_equity'), true), roa: ratio(row.net_income, average('total_assets'), true),
    debtEquity: ratio(row.total_debt, row.stockholders_equity), currentRatio: ratio(row.current_assets, row.current_liabilities),
  };
}
const object = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const list = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
const raw = (v: unknown) => finiteNumber(object(v)['raw']);
const LEGACY: Partial<Record<FinancialField, string>> = {
  total_revenue: 'totalRevenue', cost_of_revenue: 'costOfRevenue', gross_profit: 'grossProfit', research_development: 'researchDevelopment',
  selling_general_admin: 'sellingGeneralAdministrative', operating_expenses: 'totalOperatingExpenses', operating_income: 'operatingIncome',
  interest_expense: 'interestExpense', tax_provision: 'incomeTaxExpense', net_income: 'netIncome', total_assets: 'totalAssets',
  stockholders_equity: 'totalStockholderEquity', current_assets: 'totalCurrentAssets', current_liabilities: 'totalCurrentLiabilities',
};
/** Match annual fields by fiscal end date, never by array position or calendar-year assumptions. */
export function normalizeFinancials(symbol: string, timeseries: unknown, summary: unknown, now = new Date().toISOString()): AnnualFinancial[] {
  const rows = new Map<string, AnnualFinancial>();
  const get = (date: string, currency: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > now.slice(0, 10)) return null;
    let row = rows.get(date);
    if (!row) {
      row = { ...Object.fromEntries(Object.keys(FINANCIAL_FIELDS).map(k => [k, null])), symbol, fiscal_year: Number(date.slice(0, 4)), end_date: date, currency, source: 'Yahoo Finance', updated_at: now } as AnnualFinancial;
      rows.set(date, row);
    }
    if (currency) row.currency = currency;
    return row;
  };
  for (const entry of list(object(object(timeseries)['timeseries'])['result'])) {
    const item = object(entry);
    for (const [field, type] of Object.entries(FINANCIAL_FIELDS)) {
      for (const point of list(item[`annual${type}`])) {
        const p = object(point);
        if (p['periodType'] !== '12M' || typeof p['asOfDate'] !== 'string') continue;
        const value = raw(p['reportedValue']);
        if (value === null) continue;
        const row = get(p['asOfDate'], typeof p['currencyCode'] === 'string' ? p['currencyCode'] : '');
        if (row) row[field as FinancialField] = value;
      }
    }
  }
  const result = object(list(object(object(summary)['quoteSummary'])['result'])[0]);
  const currency = object(result['price'])['currency'];
  for (const [module, key] of [['incomeStatementHistory', 'incomeStatementHistory'], ['balanceSheetHistory', 'balanceSheetStatements']]) {
    for (const item of list(object(result[module!])[key!])) {
      const statement = object(item);
      const dateRaw = raw(statement['endDate']);
      if (dateRaw === null) continue;
      const row = get(new Date(dateRaw * 1000).toISOString().slice(0, 10), typeof currency === 'string' ? currency : '');
      if (!row) continue;
      for (const [field, keyName] of Object.entries(LEGACY)) {
        const value = raw(statement[keyName]);
        if (row[field as FinancialField] === null && value !== null) row[field as FinancialField] = value;
      }
    }
  }
  for (const row of rows.values()) {
    // These are explicit arithmetic identities, not guessed undisclosed expense categories.
    if (row.gross_profit === null && row.total_revenue !== null && row.cost_of_revenue !== null) row.gross_profit = row.total_revenue - row.cost_of_revenue;
    if (row.cost_of_revenue === null && row.total_revenue !== null && row.gross_profit !== null) row.cost_of_revenue = row.total_revenue - row.gross_profit;
  }
  return [...rows.values()].map(applicableFinancials).filter(r => r.currency && r.total_revenue !== null && r.net_income !== null)
    .sort((a, b) => b.end_date.localeCompare(a.end_date)).filter((r, i, all) => all.findIndex(x => x.fiscal_year === r.fiscal_year) === i).slice(0, 4);
}
export function normalizeCurrentRatios(summary: unknown, asOf: string): CurrentRatios {
  const result = object(list(object(object(summary)['quoteSummary'])['result'])[0]);
  const stats = object(result['defaultKeyStatistics']);
  const detail = object(result['summaryDetail']);
  const positive = (v: unknown) => { const n = raw(v); return n !== null && n > 0 ? n : null; };
  return { pe: positive(detail['trailingPE']) ?? positive(stats['trailingPE']), ps: positive(detail['priceToSalesTrailing12Months']), evEbitda: positive(stats['enterpriseToEbitda']), asOf };
}
export interface FlowNode { id: string; label: string; column: number; color: 'primary' | 'gain' | 'loss' | 'muted'; value: number }
export interface FlowLink { source: string; target: string; value: number }
export interface FinancialFlow { nodes: FlowNode[]; links: FlowLink[]; complete: boolean }
/** Signed profit bridges: loss/other-income inputs fund deductions; negative ribbon widths are never used. */
export function financialFlow(row: AnnualFinancial): FinancialFlow {
  const nodes: FlowNode[] = [], links: FlowLink[] = [];
  const add = (id: string, label: string, column: number, color: FlowNode['color']) => {
    if (!nodes.some(n => n.id === id)) nodes.push({ id, label, column, color, value: 0 });
    return id;
  };
  const connect = (source: string, target: string, value: number) => { if (value > 0) links.push({ source, target, value }); };
  const stage = (i: number, input: number, output: number, inputId: string, outputId: string, inputName: string, outputName: string, deductions: [string, number][]) => {
    const inputs: [string, number][] = [], outputs: [string, number][] = [];
    if (input > 0) inputs.push([add(inputId, inputName, i, i ? 'gain' : 'primary'), input]);
    if (input < 0) outputs.push([add(`${i}-input-loss`, `${inputName} loss carried forward`, i + 1, 'loss'), -input]);
    if (output > 0) outputs.push([add(outputId, outputName, i + 1, 'gain'), output]);
    if (output < 0) inputs.push([add(`${i}-loss`, `${outputName} loss`, i, 'loss'), -output]);
    deductions.forEach(([label, value], j) => {
      if (value > 0) outputs.push([add(`${i}-cost-${j}`, label, i + 1, 'loss'), value]);
      if (value < 0) inputs.push([add(`${i}-credit-${j}`, `${label} credit`, i, 'gain'), -value]);
    });
    const delta = outputs.reduce((sum, x) => sum + x[1], 0) - inputs.reduce((sum, x) => sum + x[1], 0);
    if (delta > 0.01) inputs.push([add(`${i}-adjust-in`, 'Other income / adjustment', i, 'muted'), delta]);
    if (delta < -0.01) outputs.push([add(`${i}-adjust-out`, 'Other costs / adjustment', i + 1, 'muted'), -delta]);
    // Allocate sequentially, preserving every source and destination total.
    let index = 0, remaining = outputs[0]?.[1] ?? 0;
    for (const [source, total] of inputs) {
      let left = total;
      while (left > 0.01 && index < outputs.length) {
        const target = outputs[index];
        if (!target) break;
        const amount = Math.min(left, remaining); connect(source, target[0], amount); left -= amount; remaining -= amount;
        if (remaining < 0.01) { index++; remaining = outputs[index]?.[1] ?? 0; }
      }
    }
  };
  const complete = [row.total_revenue, row.cost_of_revenue, row.gross_profit, row.operating_income, row.net_income].every(n => n !== null);
  if (!complete) return { nodes, links, complete };
  stage(0, row.total_revenue!, row.gross_profit!, 'revenue', 'gross', 'Revenue', 'Gross profit', [['Cost of revenue', row.cost_of_revenue!]]);
  const opex = row.operating_expenses ?? row.gross_profit! - row.operating_income!;
  const rd = row.research_development, sga = row.selling_general_admin;
  const costs: [string, number][] = rd !== null && sga !== null && rd >= 0 && sga >= 0 && opex >= rd + sga
    ? [['R&D', rd], ['SG&A', sga], ['Other operating costs (derived)', opex - rd - sga]]
    : [[row.operating_expenses === null ? 'Operating costs (derived)' : 'Operating expenses', opex]];
  stage(1, row.gross_profit!, row.operating_income!, 'gross', 'operating', 'Gross profit', 'Operating profit', costs);
  stage(2, row.operating_income!, row.net_income!, 'operating', 'net', 'Operating profit', 'Net income', [
    ...(row.interest_expense === null ? [] : [['Interest', row.interest_expense] as [string, number]]),
    ...(row.tax_provision === null ? [] : [['Tax', row.tax_provision] as [string, number]]),
  ]);
  for (const node of nodes) node.value = Math.max(links.filter(l => l.source === node.id).reduce((s, l) => s + l.value, 0), links.filter(l => l.target === node.id).reduce((s, l) => s + l.value, 0));
  return { nodes: nodes.filter(n => n.value > 0), links, complete };
}
export function financialMoney(value: number | null, currency = 'USD') {
  if (value === null) return '—';
  const abs = Math.abs(value); const unit = abs >= 1e9 ? 1e9 : abs >= 1e6 ? 1e6 : abs >= 1e3 ? 1e3 : 1;
  const suffix = unit === 1e9 ? 'B' : unit === 1e6 ? 'M' : unit === 1e3 ? 'K' : '';
  return `${currency === 'USD' ? '$' : currency + ' '}${(value / unit).toFixed(2)}${suffix}`;
}
