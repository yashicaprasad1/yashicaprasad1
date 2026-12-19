import { describe, expect, it, vi } from 'vitest';
import { annualRatios, financialBatch, financialFlow, mergeAnnualFinancials, normalizeFinancials, normalizeCurrentRatios, FINANCIAL_FIELDS, eligibleFinancialSymbol, type AnnualFinancial } from '@/lib/financials';
import { fetchAnnualFinancials } from '@/lib/financials.server';
import { DOW30_SYMBOLS } from '@/lib/constituents';
const row: AnnualFinancial = { ...Object.fromEntries(Object.keys(FINANCIAL_FIELDS).map(k => [k, null])), symbol: 'AAPL', fiscal_year: 2025, end_date: '2025-09-30', currency: 'USD', source: 'Yahoo Finance', updated_at: '2026-12-13T00:00:00Z', total_revenue: 100, cost_of_revenue: 40, gross_profit: 60, operating_expenses: 30, research_development: 10, selling_general_admin: 15, operating_income: 30, interest_expense: 2, tax_provision: 8, net_income: 20, total_assets: 200, stockholders_equity: 100, total_debt: 50, current_assets: 60, current_liabilities: 30 } as AnnualFinancial;
const point = (date: string, value: number, currencyCode = 'USD') => ({ asOfDate: date, periodType: '12M', currencyCode, reportedValue: { raw: value } });
const series = { timeseries: { result: [
  { annualTotalRevenue: [point('2025-09-30', 100), point('2024-09-30', 80)] },
  { annualNetIncome: [point('2024-09-30', 15), point('2025-09-30', 20)] },
  { annualCostOfRevenue: [point('2025-09-30', 40)] },
] } };

describe('annual financials and key ratios', () => {
  it('creates precisely three Dow batches of ten without other stocks', () => {
    const batches = [1, 2, 3].map(financialBatch);
    expect(batches.map(b => b.length)).toEqual([10, 10, 10]);
    expect(batches.flat()).toEqual([...DOW30_SYMBOLS]);
    expect(new Set(batches.flat()).size).toBe(30);
  });
  it('allows companies, not ETFs, mutual funds, or unknown symbols', () => {
    expect(eligibleFinancialSymbol('AAPL')).toBe(true);
    expect(eligibleFinancialSymbol('SPY')).toBe(false);
    expect(eligibleFinancialSymbol('VFIAX')).toBe(false);
    expect(eligibleFinancialSymbol('INVALID')).toBe(false);
  });
  it('joins fields by fiscal end dates and derives only exact identities', () => {
    const rows = normalizeFinancials('AAPL', series, null);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ fiscal_year: 2025, total_revenue: 100, net_income: 20, gross_profit: 60, research_development: null });
    expect(rows[1]).toMatchObject({ fiscal_year: 2024, total_revenue: 80, net_income: 15, gross_profit: null });
  });
  it('rejects quarterly, future-dated, and missing-currency reports', () => {
    const input = { timeseries: { result: [{ annualTotalRevenue: [{ ...point('2099-09-30', 1), periodType: '3M' }, point('2025-09-30', 100, '')] }, { annualNetIncome: [point('2025-09-30', 20, '')] }] } };
    expect(normalizeFinancials('AAPL', input, null)).toEqual([]);
  });
  it('caps reports to four years and does not replace reported zeros with guesses', () => {
    const dates = ['2025', '2024', '2023', '2022', '2021'].map(y => `${y}-12-31`);
    const input = { timeseries: { result: [{ annualTotalRevenue: dates.map(d => point(d, 100)) }, { annualNetIncome: dates.map(d => point(d, 0)) }] } };
    const results = normalizeFinancials('AAPL', input, null);
    expect(results.map(r => r.fiscal_year)).toEqual([2025, 2024, 2023, 2022]);
    expect(results[0]?.net_income).toBe(0);
  });
  it('calculates annual margins and ratios with averaged matching-year assets and equity', () => {
    expect(annualRatios(row, { ...row, fiscal_year: 2024, total_assets: 100, stockholders_equity: 60 })).toMatchObject({ grossMargin: 60, operatingMargin: 30, netMargin: 20, rdRevenue: 10, roe: 25, roa: 20 / 150 * 100, debtEquity: 0.5, currentRatio: 2 });
  });
  it('shows missing ratios for missing or non-positive denominators, not misleading zeros', () => {
    expect(annualRatios({ ...row, total_revenue: 0, stockholders_equity: -10 }, row)).toMatchObject({ grossMargin: null, netMargin: null, roe: null, roa: null, debtEquity: null });
    expect(annualRatios(row, { ...row, fiscal_year: 2023 }).roe).toBeNull();
  });
  it('keeps current valuations dated independently of fiscal year', () => {
    expect(normalizeCurrentRatios({ quoteSummary: { result: [{ summaryDetail: { trailingPE: { raw: 25 }, priceToSalesTrailing12Months: { raw: 5 } }, defaultKeyStatistics: { enterpriseToEbitda: { raw: 18 } } }] } }, '2026-12-13T00:00:00Z')).toEqual({ pe: 25, ps: 5, evEbitda: 18, asOf: '2026-12-13T00:00:00Z' });
  });
  it('balances all flows and splits disclosed R&D and SG&A without double-counting', () => {
    const flow = financialFlow(row);
    expect(flow.complete).toBe(true);
    expect(flow.nodes.find(n => n.label === 'Other operating costs (derived)')?.value).toBe(5);
    for (const id of ['gross', 'operating']) expect(flow.links.filter(l => l.source === id).reduce((s, l) => s + l.value, 0)).toBe(flow.links.filter(l => l.target === id).reduce((s, l) => s + l.value, 0));
    expect(flow.nodes.find(n => n.id === 'net')?.value).toBe(20);
  });
  it('represents net loss and tax credits with positive links and explicit sources', () => {
    const flow = financialFlow({ ...row, tax_provision: -5, net_income: -10 });
    expect(flow.nodes.some(n => n.label === 'Net income loss')).toBe(true);
    expect(flow.nodes.some(n => n.label === 'Tax credit')).toBe(true);
    expect(flow.links.every(l => l.value > 0)).toBe(true);
  });
  it('handles operating losses without a fictitious positive operating profit', () => {
    const flow = financialFlow({ ...row, operating_expenses: 80, operating_income: -20, net_income: -30 });
    expect(flow.nodes.some(n => n.label === 'Operating profit loss')).toBe(true);
    expect(flow.nodes.find(n => n.id === 'operating')).toBeUndefined();
    expect(flow.links.every(l => Number.isFinite(l.value) && l.value > 0)).toBe(true);
  });
  it('never draws a complete Sankey for missing key figures', () => {
    expect(financialFlow({ ...row, operating_income: null })).toEqual({ nodes: [], links: [], complete: false });
  });
  it('does not display non-applicable financial-company gross-profit placeholders as zero margins', () => {
    const financialCompany = mergeAnnualFinancials([], [{ ...row, gross_profit: 0, cost_of_revenue: 0, operating_income: null }])[0]!;
    expect(financialCompany.gross_profit).toBeNull();
    expect(annualRatios(financialCompany).grossMargin).toBeNull();
    expect(annualRatios(financialCompany).netMargin).toBe(20);
    expect(financialFlow(financialCompany).complete).toBe(false);
  });
  it('preserves stored years and missing line items on partial refresh without discarding reported zero', () => {
    const prior = { ...row, fiscal_year: 2024, end_date: '2024-09-30' };
    const merged = mergeAnnualFinancials([{ ...row, tax_provision: null, net_income: 0 }], [row, prior]);
    expect(merged).toHaveLength(2);
    expect(merged[0]).toMatchObject({ tax_provision: 8, net_income: 0 });
    expect(mergeAnnualFinancials([], [row, prior])).toEqual([row, prior]);
  });
  it('retains usable annual data when one provider endpoint fails', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response('Unavailable', { status: 503 })).mockResolvedValueOnce(Response.json(series));
    const result = await fetchAnnualFinancials('AAPL', { cookie: '', crumb: '' }, '2026-12-13T00:00:00Z', request);
    expect(result.statements).toHaveLength(2);
    expect(result.current).toBeNull();
  });
  it('reports provider failure instead of empty financials when both endpoints fail', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response('Unavailable', { status: 503 }));
    await expect(fetchAnnualFinancials('AAPL', { cookie: '', crumb: '' }, undefined, request)).rejects.toThrow('Financial provider unavailable');
  });
});
