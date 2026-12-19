import { createClient } from '@supabase/supabase-js';
import type { Database, Json } from '@/integrations/supabase/types';
import { FINANCIAL_FIELDS, eligibleFinancialSymbol, mergeAnnualFinancials, normalizeFinancials, normalizeCurrentRatios, type FinancialResult, type AnnualFinancial, type CurrentRatios } from './financials';

const UA = { 'User-Agent': 'Mozilla/5.0' };
export async function financialSession() {
  const response = await fetch('https://fc.yahoo.com', { headers: UA, redirect: 'manual', signal: AbortSignal.timeout(8000) });
  const cookie = (response.headers.get('set-cookie') ?? '').split(';')[0] ?? '';
  const crumbResponse = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', { headers: { ...UA, cookie }, signal: AbortSignal.timeout(8000) });
  const crumb = (await crumbResponse.text()).trim();
  if (!crumbResponse.ok || !crumb || crumb.includes('<')) throw new Error('Financial provider unavailable');
  return { cookie, crumb };
}
export async function fetchAnnualFinancials(symbol: string, session: Awaited<ReturnType<typeof financialSession>>, now = new Date().toISOString(), request: typeof fetch = fetch) {
  const modules = 'incomeStatementHistory,balanceSheetHistory,defaultKeyStatistics,summaryDetail,price';
  const types = Object.values(FINANCIAL_FIELDS).map(v => `annual${v}`).join(',');
  const end = Math.floor(Date.parse(now) / 1000), start = end - 6 * 366 * 86400;
  const urls = [
    `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?crumb=${encodeURIComponent(session.crumb)}&modules=${modules}`,
    `https://query1.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(symbol)}?symbol=${encodeURIComponent(symbol)}&type=${types}&period1=${start}&period2=${end}&crumb=${encodeURIComponent(session.crumb)}`,
  ];
  const responses = await Promise.allSettled(urls.map(async url => {
    const response = await request(url, { headers: { ...UA, cookie: session.cookie }, signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`Financial provider HTTP ${response.status}`);
    return response.json() as Promise<unknown>;
  }));
  const summary = responses[0]?.status === 'fulfilled' ? responses[0].value : null;
  const series = responses[1]?.status === 'fulfilled' ? responses[1].value : null;
  if (!summary && !series) throw new Error('Financial provider unavailable');
  return { statements: normalizeFinancials(symbol, series, summary, now), current: summary ? normalizeCurrentRatios(summary, now) : null };
}
function publicClient() {
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
  return createClient<Database>(process.env['SUPABASE_URL']!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key); return fetch(input, { ...init, headers });
    } },
  });
}
/** Writes contain only provider responses for allowlisted stock symbols, never caller-supplied financial figures. */
export async function loadAnnualFinancials(symbol: string, force = false, session?: Awaited<ReturnType<typeof financialSession>>): Promise<FinancialResult> {
  if (!eligibleFinancialSymbol(symbol)) return { statements: [], current: null, status: 'unavailable' };
  const db = publicClient();
  const [annual, profile] = await Promise.all([
    db.from('company_financials').select('*').eq('symbol', symbol).order('fiscal_year', { ascending: false }).limit(4),
    db.from('company_profiles').select('financial_ratios,financials_checked_at,financials_status').eq('symbol', symbol).maybeSingle(),
  ]);
  if (annual.error || profile.error) throw new Error('Could not load annual financials.');
  const statements = mergeAnnualFinancials([], (annual.data ?? []).map(row => ({ ...row, ...Object.fromEntries(Object.keys(FINANCIAL_FIELDS).map(field => [field, row[field as keyof typeof row] === null ? null : Number(row[field as keyof typeof row])])) })) as AnnualFinancial[]);
  const current = profile.data?.financial_ratios as unknown as CurrentRatios | null ?? null;
  const checked = profile.data?.financials_checked_at;
  const lastStatus = profile.data?.financials_status;
  const ttl = lastStatus === 'ready' && statements.length ? 7 * 86400_000 : 3600_000;
  if (!force && checked && Date.now() - Date.parse(checked) < ttl) return { statements, current, status: lastStatus === 'error' || lastStatus === 'stale' ? lastStatus : statements.length ? 'ready' : 'unavailable' };
  const now = new Date().toISOString();
  try {
    const fetched = await fetchAnnualFinancials(symbol, session ?? await financialSession(), now);
    const merged = mergeAnnualFinancials(fetched.statements, statements);
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    if (fetched.statements.length) {
      const { error } = await supabaseAdmin.from('company_financials').upsert(merged, { onConflict: 'symbol,fiscal_year' });
      if (error) throw new Error('Could not store annual financials');
    }
    const status = fetched.statements.length ? 'ready' : statements.length ? 'stale' : 'unavailable';
    const { error } = await supabaseAdmin.from('company_profiles').upsert({ symbol, financials_checked_at: now, financials_status: status, ...(fetched.current ? { financial_ratios: fetched.current as unknown as Json } : {}) });
    if (error) throw new Error('Could not store current financial ratios');
    // Preserve previously stored years when a provider response is partial or empty.
    return { statements: merged, current: fetched.current ?? current, status: fetched.statements.length ? 'ready' : merged.length ? 'stale' : 'unavailable' };
  } catch (error) {
    console.error('Annual financials lookup failed', symbol, error instanceof Error ? error.message : 'Unknown error');
    // Durable backoff for failed public lookups; no unbounded per-worker cache.
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    await supabaseAdmin.from('company_profiles').upsert({ symbol, financials_checked_at: now, financials_status: statements.length ? 'stale' : 'error' });
    return { statements, current, status: statements.length ? 'stale' : 'error' };
  }
}
