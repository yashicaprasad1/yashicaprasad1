import { describe, expect, it } from "vitest";
import { NEWS_TABS, SECTOR_TICKERS, CRYPTO_TICKERS, newsSymbols, filterNews, extractTickers, isEarningsNews, mergeNews, parseNewsTab, parseRss, sourceFromLink } from "@/lib/news";

const xml = `<rss><channel><item><title>Apple beats Q4 earnings &amp; raises guidance</title><link>https://x.com/a?.tsrc=rss</link><pubDate>Fri, 11 Dec 2026 16:50:00 +0000</pubDate><description>Big quarter</description></item><item><title>No link</title></item></channel></rss>`;

describe("news", () => {
  it("parses valid items and tags the ticker", () => {
    const items = parseRss(xml, "AAPL");
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ title: "Apple beats Q4 earnings & raises guidance", tickers: ["AAPL"], published: "2026-12-11T16:50:00.000Z" });
  });
  it("merges the same article from two ticker feeds", () => {
    const merged = mergeNews([parseRss(xml, "AAPL"), parseRss(xml, "MSFT")]);
    expect(merged).toHaveLength(1);
    expect(merged[0]?.tickers).toEqual(["AAPL", "MSFT"]);
  });
  it("detects earnings headlines", () => {
    expect(isEarningsNews({ title: "Nvidia quarterly results top estimates", summary: "" })).toBe(true);
    expect(isEarningsNews({ title: "iPhone settlement payouts", summary: "class action" })).toBe(false);
  });
  it("falls back to Yours for unknown tabs", () => {
    expect(parseNewsTab("energy")).toBe("energy");
    expect(parseNewsTab("bogus")).toBe("yours");
  });
  it("detects index tickers in publisher stories without common-word false positives", () => {
    expect(extractTickers("Why Is Nvidia (NVDA) Stock Rising? CEO says AI demand lifts $AAPL", ["NVDA", "AAPL", "AI"])).toEqual(["NVDA", "AAPL"]);
  });
  it("names the publisher from the article host", () => {
    expect(sourceFromLink("https://www.benzinga.com/markets/1")).toBe("Benzinga");
    expect(sourceFromLink("https://finance.yahoo.com/news/x")).toBe("Yahoo Finance");
    expect(parseRss(xml, null, "PBS NewsHour")[0]?.source).toBe("PBS NewsHour");
  });
  it("places All after Yours, followed by Macro, and Crypto last", () => {
    expect(NEWS_TABS.map((tab) => tab.value).slice(0, 4)).toEqual(["yours", "all", "macro", "earnings"]);
    expect(NEWS_TABS.at(-1)?.value).toBe("crypto");
    expect(Object.keys(SECTOR_TICKERS)).toHaveLength(11);
  });
  it("combines watchlist, sector, macro and crypto symbols without duplicates", () => {
    const symbols = newsSymbols("all", ["NVDA", "FTNT"]);
    for (const symbol of [...Object.values(SECTOR_TICKERS).flat(), ...CRYPTO_TICKERS, ...newsSymbols("macro", []), "FTNT"]) expect(symbols).toContain(symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
    expect(symbols.length).toBeLessThanOrEqual(120);
  });
  it("keeps macro and crypto relevant and lets All retain both", () => {
    const base = parseRss(xml, "AAPL")[0]!;
    const macro = { ...base, title: "Federal Reserve interest rates outlook", summary: "" };
    const crypto = { ...base, title: "Bitcoin and Ethereum rally", summary: "" };
    const other = { ...base, title: "Apple unveils new phone", summary: "" };
    expect(filterNews([macro, crypto, other], "macro")).toEqual([macro]);
    expect(filterNews([macro, crypto, other], "crypto")).toEqual([crypto]);
    expect(filterNews([macro, crypto, other], "all")).toEqual([macro, crypto, other]);
  });

});
