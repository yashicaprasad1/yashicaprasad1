import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { summarizeCandles, type MarketSnapshot } from "./market-list";
import type { Candle } from "./candles";

export const getMarketSnapshots = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ symbols: z.array(z.string().regex(/^[A-Z.\-]{1,10}$/)).max(50) }).parse(input))
  .handler(async ({ data }): Promise<Record<string, MarketSnapshot>> => {
    if (!data.symbols.length) return {};
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const db = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
            headers.delete("Authorization");
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });
    const fromDate = `${new Date().getUTCFullYear() - 1}-01-01`;
    const { data: profiles, error: profileError } = await db
      .from("company_profiles")
      .select("*")
      .in("symbol", data.symbols)
      .limit(50);
    if (profileError) throw new Error("Couldn't load stored company figures.");
    const grouped: Record<string, Candle[]> = {};
    // One batched read for a visible page, paged past the database's 1,000-row cap.
    for (let from = 0; from < 35000; from += 1000) {
      const { data: rows, error } = await db
        .from("daily_candles")
        .select("symbol,date,close")
        .in("symbol", data.symbols)
        .gte("date", fromDate)
        .order("symbol")
        .order("date")
        .range(from, from + 999);
      if (error) throw new Error("Couldn't load stored closing prices. Please try again.");
      for (const row of rows) (grouped[row.symbol] ??= []).push({ date: row.date, close: Number(row.close) });
      if (rows.length < 1000) break;
    }
    const result: Record<string, MarketSnapshot> = {};
    for (const [symbol, points] of Object.entries(grouped)) {
      const snapshot = summarizeCandles(points);
      if (snapshot) {
        const p = profiles.find((p) => p.symbol === symbol);
        snapshot.profile = p
          ? {
              sector: p.sector,
              industry: p.industry,
              marketCap: p.market_cap,
              peRatio: p.pe_ratio,
              dividendYield: p.dividend_yield,
              description: p.description,
              aum: p.aum,
              expenseRatio: p.expense_ratio,
              fundFamily: p.fund_family,
              updatedAt: p.updated_at,
            }
          : null;
        result[symbol] = snapshot;
      }
    }
    return result;
  });
