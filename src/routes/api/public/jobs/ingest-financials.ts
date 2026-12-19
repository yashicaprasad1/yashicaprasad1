import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
import { financialBatch } from '@/lib/financials';

export const Route = createFileRoute('/api/public/jobs/ingest-financials')({
  server: { handlers: { POST: async ({ request }) => {
    const failure = await authenticateCronRequest(request);
    if (failure) return failure;
    const parsed = z.object({ batch: z.number().int().min(1).max(3) }).safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return Response.json({ error: 'Choose batch 1, 2 or 3.' }, { status: 400 });
    const { loadAnnualFinancials, financialSession } = await import('@/lib/financials.server');
    let session: Awaited<ReturnType<typeof financialSession>>;
    try { session = await financialSession(); } catch { return Response.json({ error: 'Financial provider unavailable.' }, { status: 503 }); }
    const symbols = financialBatch(parsed.data.batch);
    const results: Record<string, { status: string; years: number[] }> = {};
    // Two symbols at a time means four provider requests; preserve per-symbol successes.
    for (let index = 0; index < symbols.length; index += 2) {
      await Promise.all(symbols.slice(index, index + 2).map(async symbol => {
        try {
          const result = await loadAnnualFinancials(symbol, true, session);
          results[symbol] = { status: result.status, years: result.statements.map(row => row.fiscal_year) };
        } catch { results[symbol] = { status: 'error', years: [] }; }
      }));
    }
    return Response.json({ batch: parsed.data.batch, results }, { status: Object.values(results).some(r => r.status === 'error' || r.status === 'stale') ? 503 : 200 });
  } } },
});
