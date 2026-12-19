import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { REAL_HISTORY_SYMBOLS, hasRealHistory } from "./candles";
import type { AdminHealth, RefreshResult } from "./admin";

/** Administrators only: stored data coverage for every tracked symbol. The database rejects other callers. */
export const getAdminHealth = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminHealth> => {
    const { data, error } = await context.supabase.rpc("admin_data_health", { p_symbols: [...REAL_HISTORY_SYMBOLS] });
    if (error || !data) throw new Error("The data health report couldn't be loaded.");
    return data as unknown as AdminHealth;
  });

/** Administrators only: reload one tracked symbol's prices and company details now. */
export const adminRefreshSymbol = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ symbol: z.string().trim().toUpperCase().regex(/^[A-Z.\-]{1,10}$/), range: z.enum(["5d", "1y", "10y"]) }).parse(input))
  .handler(async ({ data, context }): Promise<RefreshResult> => {
    const role = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (role.error || role.data !== true) throw new Error("Admins only.");
    if (!hasRealHistory(data.symbol)) throw new Error("That symbol isn't tracked.");
    const { ingestSymbol } = await import("./candles.server");
    const { ingestProfiles } = await import("./profiles.server");
    let prices: number | "failed" = "failed";
    try { prices = await ingestSymbol(data.symbol, data.range); } catch (e) { console.error("admin refresh prices", data.symbol, e instanceof Error ? e.message : e); }
    let details: "ok" | "failed" = "failed";
    try { details = (await ingestProfiles([data.symbol]))[data.symbol] === "ok" ? "ok" : "failed"; } catch { details = "failed"; }
    return { symbol: data.symbol, prices, details };
  });
