import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchIndexQuote, INDEX_SYMBOLS } from "../lib/indices.server";

afterEach(() => vi.unstubAllGlobals());

describe("index quotes", () => {
  it("tracks futures plus VIX, gold, bitcoin and crude", () => {
    expect(INDEX_SYMBOLS.map((i) => i.symbol)).toEqual(["SP500-USD", "NDX42522-USD", "DJIA-USD", "RTY=F", "^VIX", "10Y=F", "GC=F", "BTC-USD", "CL=F"]);
  });

  it("calculates daily percentage change from previous close, not the range baseline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ chart: { result: [{ meta: { regularMarketPrice: 110, previousClose: 100, chartPreviousClose: 90, regularMarketTime: 1795804719 } }] } })));
    expect(await fetchIndexQuote("^GSPC")).toEqual({ price: 110, change: 10, changeValue: 10, time: 1795804719 });
  });

  it("rejects missing timestamps rather than presenting an undated quote", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ chart: { result: [{ meta: { regularMarketPrice: 110, previousClose: 100 } }] } })));
    await expect(fetchIndexQuote("^GSPC")).rejects.toThrow("No quote");
  });

  it("rejects provider failures so callers can show the fallback", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    await expect(fetchIndexQuote("^GSPC")).rejects.toThrow("Yahoo 429");
  });
});