import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { REAL_HISTORY_SYMBOLS } from '@/lib/candles';
import { STARTER_ETFS } from '@/lib/monthly';
const Body = z.object({symbols:z.array(z.string().regex(/^[A-Z.\-]{1,10}$/)).min(1).max(10),backfill:z.boolean().default(false)});
export const Route = createFileRoute('/api/public/jobs/ingest-monthly')({server:{handlers:{POST:async ({request})=>{
  const failure = await authenticateCronRequest(request); if (failure) return failure;
  const parsed = Body.safeParse(await request.json().catch(()=>null));
  if (!parsed.success || parsed.data.symbols.some(s=>![...REAL_HISTORY_SYMBOLS,...STARTER_ETFS].includes(s))) return Response.json({error:'Invalid symbols'},{status:400});
  const {ingestMonthly} = await import('@/lib/monthly.server');
  const results:Record<string,number|string> = {};
  for (const symbol of parsed.data.symbols) {
    try {results[symbol] = await ingestMonthly(symbol,parsed.data.backfill,STARTER_ETFS.includes(symbol));}
    catch (error) {console.error('monthly ingestion',symbol,error);results[symbol]='failed';}
  }
  return Response.json({results},{status:Object.values(results).includes('failed')?503:200});
}}}});
