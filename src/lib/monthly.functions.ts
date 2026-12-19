import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { Database } from '@/integrations/supabase/types';
import type { MonthlyCandle, DrawdownEpisode } from './monthly';
export const getMonthlyHistory = createServerFn({method:'GET'})
  .inputValidator(input => z.object({symbol:z.string().regex(/^[A-Z.\-]{1,10}$/)}).parse(input))
  .handler(async ({data}): Promise<{candles:MonthlyCandle[]; episodes:DrawdownEpisode[]; activeEpisode:DrawdownEpisode|null; asOf:string|null}> => {
    const key = process.env['SUPABASE_PUBLISHABLE_KEY']!;
    const db = createClient<Database>(process.env['SUPABASE_URL']!,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey',key); return fetch(input,{...init,headers});
    }}});
    const [bars,summary] = await Promise.all([
      db.from('monthly_candles').select('date,close,change_pct').eq('symbol',data.symbol).order('date').limit(1000),
      db.from('monthly_drawdowns').select('episodes,active_episode,as_of').eq('symbol',data.symbol).maybeSingle(),
    ]);
    if (bars.error || summary.error) throw new Error('Could not load monthly history');
    return {candles:bars.data.map(r=>({date:r.date,close:Number(r.close),changePct:r.change_pct == null ? null : Number(r.change_pct)})),
      episodes:(summary.data?.episodes ?? []) as unknown as DrawdownEpisode[], activeEpisode:(summary.data?.active_episode ?? null) as unknown as DrawdownEpisode|null, asOf:summary.data?.as_of ?? null};
  });
