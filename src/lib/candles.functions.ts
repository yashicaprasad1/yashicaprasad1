import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { Candle } from "./candles";

export const getCandles = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ symbol: z.string().min(1).max(10) }).parse(d))
  .handler(async ({ data }): Promise<Candle[]> => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const db = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      } },
    });
    const out: Candle[] = [];
    // PostgREST caps responses at 1000 rows, so page through.
    for (let from = 0; ; from += 1000) {
      const { data: rows, error } = await db.from("daily_candles").select("date, close").eq("symbol", data.symbol.toUpperCase()).order("date").range(from, from + 999);
      if (error) { console.error("getCandles", error); throw new Error("Couldn't load price history"); }
      out.push(...rows.map((r) => ({ date: r.date, close: Number(r.close) })));
      if (rows.length < 1000) break;
    }
    return out;
  });
