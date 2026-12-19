import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

const Body = z.object({ symbols: z.array(z.string().regex(/^[A-Z.\-]{1,10}$/)).min(1).max(25) });

export const Route = createFileRoute("/api/public/jobs/ingest-profiles")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;
        const parsed = Body.safeParse(await request.json().catch(() => ({})));
        if (!parsed.success) return Response.json({ error: "Invalid body" }, { status: 400 });
        const { ingestProfiles } = await import("@/lib/profiles.server");
        return Response.json({ results: await ingestProfiles(parsed.data.symbols) });
      },
    },
  },
});
