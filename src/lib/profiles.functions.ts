import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { AnnualReturns, Cagr } from "./cagr";

export interface CompanyProfile { sector: string | null; industry: string | null; marketCap: number | null; peRatio: number | null; dividendYield: number | null; description: string | null; aum?: number | null; expenseRatio?: number | null; fundFamily?: string | null; updatedAt: string; cagr?: Cagr; annualReturns?: AnnualReturns | null; returnsAsOf?: string | null }

export const getCompanyProfile = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ symbol: z.string().regex(/^[A-Z.\-]{1,10}$/) }).parse(input))
  .handler(async ({ data }): Promise<CompanyProfile | null> => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const db = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    const { data: row, error } = await db.from("company_profiles").select("*").eq("symbol", data.symbol).maybeSingle();
    if (error) throw new Error("Couldn't load company details.");
    if (!row) return null;
    const n = (v: number | null) => (v === null ? null : Number(v));
    return { sector: row.sector, industry: row.industry, marketCap: n(row.market_cap), peRatio: n(row.pe_ratio), dividendYield: n(row.dividend_yield), description: row.description, aum: n(row.aum), expenseRatio: n(row.expense_ratio), fundFamily: row.fund_family, updatedAt: row.updated_at,
      cagr: { 1: n(row.cagr_1y), 2: n(row.cagr_2y), 3: n(row.cagr_3y), 5: n(row.cagr_5y), 10: n(row.cagr_10y) },
      annualReturns: (row.annual_returns as AnnualReturns | null) ?? null, returnsAsOf: row.returns_as_of };
  });
