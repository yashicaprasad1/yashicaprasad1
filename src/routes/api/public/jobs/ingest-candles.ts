import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { REAL_HISTORY_SYMBOLS } from "@/lib/candles";

const Body = z.object({
  symbols: z.array(z.string().regex(/^[A-Z.\-]{1,10}$/)).max(25).optional(),
  refreshProfiles: z.boolean().default(false),
  range: z.enum(["5d", "1mo", "1y", "10y"]).default("5d"),
});

export const Route = createFileRoute("/api/public/jobs/ingest-candles")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const parsed = Body.safeParse(await request.json().catch(() => ({})));
        if (!parsed.success) return Response.json({ error: "Invalid body" }, { status: 400 });
        const { ingestSymbol } = await import("@/lib/candles.server");
        const symbols = parsed.data.symbols ?? [...REAL_HISTORY_SYMBOLS];
        const results: Record<string, number | string> = {};
        for (const s of symbols) {
          try { results[s] = await ingestSymbol(s, parsed.data.range); }
          catch (e) { console.error(e); results[s] = "failed"; }
        }
        let profiles: Record<string, string> = {};
        if (parsed.data.refreshProfiles) {
          try {
            const { ingestProfiles } = await import("@/lib/profiles.server");
            profiles = await ingestProfiles(symbols);
          } catch {
            profiles = Object.fromEntries(symbols.map((s) => [s, "failed"]));
          }
        }
        const failed = Object.values(results).includes("failed") || Object.values(profiles).includes("failed");
        return Response.json({ results, profiles }, { status: failed ? 503 : 200 });
      },
    },
  },
});
