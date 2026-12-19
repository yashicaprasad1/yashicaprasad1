import { supabaseAdmin } from "@/integrations/supabase/client.server";

const UA = { "User-Agent": "Mozilla/5.0" };

/** Yahoo's quoteSummary needs a session cookie plus a matching crumb. */
export async function getYahooSession() {
  const res = await fetch("https://fc.yahoo.com", { headers: UA, redirect: "manual", signal: AbortSignal.timeout(8000) });
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  const c = await fetch("https://query1.finance.yahoo.com/v1/test/getcrumb", { headers: { ...UA, cookie }, signal: AbortSignal.timeout(8000) });
  const crumb = (await c.text()).trim();
  if (!c.ok || !crumb || crumb.includes("<")) throw new Error(`Yahoo crumb failed (${c.status})`);
  return { cookie, crumb };
}

type Raw = { raw?: number } | undefined;
const num = (v: Raw) => (typeof v?.raw === "number" && Number.isFinite(v.raw) ? v.raw : null);

export async function ingestProfiles(symbols: string[]) {
  const { cookie, crumb } = await getYahooSession();
  const results: Record<string, string> = {};
  for (const symbol of symbols) {
    try {
      const url = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${encodeURIComponent(symbol)}?crumb=${encodeURIComponent(crumb)}&modules=summaryDetail,assetProfile,fundProfile`;
      const res = await fetch(url, { headers: { ...UA, cookie }, signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const json = (await res.json()) as { quoteSummary?: { result?: { summaryDetail?: Record<string, Raw>; assetProfile?: { sector?: string; industry?: string; longBusinessSummary?: string }; fundProfile?: { categoryName?: string; family?: string; legalType?: string; feesExpensesInvestment?: { annualReportExpenseRatio?: Raw } } }[] } };
      const r = json.quoteSummary?.result?.[0];
      if (!r) throw new Error("no data");
      const d = r.summaryDetail ?? {};
      if (r.fundProfile) {
        const aum = num(d["totalAssets"]);
        if (aum === null) throw new Error("Incomplete fund profile");
        const er = num(r.fundProfile.feesExpensesInvestment?.annualReportExpenseRatio);
        const fy = num(d["yield"]);
        const { error } = await supabaseAdmin.from("company_profiles").upsert({
          symbol,
          sector: r.fundProfile.categoryName || null,
          industry: r.fundProfile.legalType || null,
          market_cap: null,
          aum,
          expense_ratio: er === null ? null : Math.round(er * 1000000) / 10000,
          fund_family: r.fundProfile.family || null,
          pe_ratio: num(d["trailingPE"]),
          dividend_yield: fy === null ? null : Math.round(fy * 10000) / 100,
          description: r.assetProfile?.longBusinessSummary?.slice(0, 1200) || null,
          updated_at: new Date().toISOString(),
        });
        if (error) throw new Error(error.message);
        results[symbol] = "ok";
        continue;
      }
      if (!r.assetProfile?.sector || num(d["marketCap"]) === null) throw new Error("Incomplete company profile");
      const dy = num(d["dividendYield"]);
      const { error } = await supabaseAdmin.from("company_profiles").upsert({
        symbol,
        sector: r.assetProfile?.sector || null,
        industry: r.assetProfile?.industry || null,
        market_cap: num(d["marketCap"]),
        pe_ratio: num(d["trailingPE"]),
        dividend_yield: dy === null ? null : Math.round(dy * 10000) / 100,
        description: r.assetProfile?.longBusinessSummary?.slice(0, 1200) || null,
        updated_at: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
      results[symbol] = "ok";
    } catch (e) {
      console.error(`Profile ${symbol} refresh failed`);
      results[symbol] = "failed";
    }
  }
  return results;
}
