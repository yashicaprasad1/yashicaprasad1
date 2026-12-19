import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { completedMonthlyRows, monthlyEpisodes } from './monthly';

interface YahooResult { meta: { gmtoffset: number }; timestamp?: number[]; indicators: {
  quote: { open: (number|null)[]; high: (number|null)[]; low: (number|null)[]; close: (number|null)[]; volume: (number|null)[] }[];
  adjclose?: { adjclose: (number|null)[] }[];
} }
async function fetchBars(symbol: string, interval: '1mo' | '1d', since: string) {
  const period1 = Math.floor(new Date(`${since}T00:00:00Z`).getTime()/1000);
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?period1=${period1}&period2=${Math.floor(Date.now()/1000)}&interval=${interval}`;
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error(`Yahoo returned ${response.status}`);
  const json = await response.json() as { chart: { result?: YahooResult[] } };
  const result = json.chart.result?.[0], quote = result?.indicators.quote[0];
  if (!result?.timestamp || !quote) throw new Error('No Yahoo history');
  return result.timestamp.flatMap((t,i) => {
    const open = quote.open[i], high = quote.high[i], low = quote.low[i], close = quote.close[i];
    if (open == null || high == null || low == null || close == null || close <= 0) return [];
    return [{ symbol, date: new Date((t + (interval === '1mo' ? 0 : result.meta.gmtoffset))*1000).toISOString().slice(0,10), open, high, low, close,
      adj_close: result.indicators.adjclose?.[0]?.adjclose[i] ?? close, volume: quote.volume[i] ?? 0 }];
  });
}
export async function ingestMonthly(symbol: string, backfill: boolean, isEtf: boolean) {
  const now = new Date();
  const since = backfill ? `${now.getUTCFullYear()-11}-01-01` : `${now.getUTCFullYear()-1}-12-01`;
  const [monthly, daily] = await Promise.all([fetchBars(symbol,'1mo',since), fetchBars(symbol,'1d',since)]);
  const firstDays = new Map<string,string>();
  for (const bar of daily) if (!firstDays.has(bar.date.slice(0,7))) firstDays.set(bar.date.slice(0,7),bar.date);
  const uniqueMonths = new Map<string, (typeof monthly)[number]>();
  for (const bar of monthly) if (!uniqueMonths.has(bar.date.slice(0,7))) uniqueMonths.set(bar.date.slice(0,7),bar);
  const stamped = [...uniqueMonths.values()].flatMap(bar => {
    const first = firstDays.get(bar.date.slice(0,7));
    return first ? [{...bar,date:first}] : [];
  });
  const rows = completedMonthlyRows(stamped,now.toISOString().slice(0,10));
  if (!rows.length) throw new Error('No completed monthly bars');
  // An incremental fetch's first month is only a return baseline; never overwrite its stored return.
  const saved = backfill ? rows : rows.slice(1);
  if (saved.length) {
    const {error} = await supabaseAdmin.from('monthly_candles').upsert(saved,{onConflict:'symbol,date'});
    if (error) throw new Error(error.message);
  }
  if (isEtf) for (let i=0;i<daily.length;i+=500) {
    const {error} = await supabaseAdmin.from('daily_candles').upsert(daily.slice(i,i+500),{onConflict:'symbol,date'});
    if (error) throw new Error(error.message);
  }
  const {data,error} = await supabaseAdmin.from('monthly_candles').select('date,close').eq('symbol',symbol).order('date').limit(1000);
  if (error || !data?.length) throw new Error('Monthly read failed');
  const cutoff = `${now.getUTCFullYear()-10}-${String(now.getUTCMonth()+1).padStart(2,'0')}-01`;
  const history = data.filter(p => p.date >= cutoff).map(p => ({date:p.date,close:Number(p.close)}));
  const summary = monthlyEpisodes(history);
  const asOf = history.at(-1)?.date;
  if (!asOf) throw new Error('No monthly summary history');
  const {error: summaryError} = await supabaseAdmin.from('monthly_drawdowns').upsert({symbol,as_of:asOf,
    episodes: JSON.parse(JSON.stringify(summary.episodes)), active_episode: JSON.parse(JSON.stringify(summary.activeEpisode)), updated_at:now.toISOString()});
  if (summaryError) throw new Error(summaryError.message);
  return saved.length;
}
