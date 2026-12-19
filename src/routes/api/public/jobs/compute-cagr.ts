import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { hasRealHistory } from "@/lib/candles";

const Body = z.object({ symbols: z.array(z.string().regex(/^[A-Z.\-]{1,10}$/)).min(1).max(25) });

export const Route = createFileRoute("/api/public/jobs/compute-cagr")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const failure = await authenticateCronRequest(request);
        if (failure) return failure;
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success || parsed.data.symbols.some((s) => !hasRealHistory(s)))
          return Response.json({ error: "Invalid symbols" }, { status: 400 });
        const { computeReturns } = await import("@/lib/cagr.server");
        const results: Record<string, string> = {};
        for (const symbol of parsed.data.symbols) {
          try { results[symbol] = await computeReturns(symbol); }
          catch (error) { console.error("compute returns", symbol, error); results[symbol] = "failed"; }
        }
        return Response.json({ results }, { status: Object.values(results).includes("failed") ? 503 : 200 });
      },
    },
  },
});
