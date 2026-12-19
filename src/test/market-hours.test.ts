import { describe, expect, it } from "vitest";
import { formatStamp, isUsMarketOpen } from "@/lib/market-hours";
import { getMarketPage, nextSort, withLiveQuote } from "@/lib/market-list";
import { ASSETS } from "@/lib/market-data";
import { pickLiveMovers, shouldUseLiveMovers } from "@/lib/market-movers-live";

describe("market hours and size sort", () => {
  it("is open 9:30–16:00 New York on weekdays only", () => {
    expect(isUsMarketOpen(new Date("2026-12-14T14:29:00Z"))).toBe(false);
    expect(isUsMarketOpen(new Date("2026-12-14T14:30:00Z"))).toBe(true);
    expect(isUsMarketOpen(new Date("2026-12-14T21:00:00Z"))).toBe(false);
    expect(isUsMarketOpen(new Date("2026-12-12T16:00:00Z"))).toBe(false);
  });
  it("formats timestamps as DD-MON-YYYY HH24:MI", () => {
    expect(formatStamp(Date.parse("2026-12-14T19:02:00Z") / 1000)).toBe("14-DEC-2026 19:02");
  });
  it("sorts tabs by size, largest first, unknown sizes last", () => {
    const rows = getMarketPage({ type: "dow30" }, undefined, { MSFT: 3e12, AAPL: 4e12 }).rows.map((r) => r.symbol);
    expect(rows.slice(0, 2)).toEqual(["AAPL", "MSFT"]);
  });
  it("sorts the All tab by YTD, strongest first, unknown last", () => {
    const rows = getMarketPage({}, undefined, { AAPL: 4e12, MSFT: 3e12 }, { MSFT: 30, NVDA: 55, AAPL: -4 }).rows.map((r) => r.symbol);
    expect(rows.slice(0, 3)).toEqual(["NVDA", "MSFT", "AAPL"]);
  });
});

describe("live movers", () => {
  const open = new Date("2026-12-15T15:00:00Z");
  const t = Date.parse("2026-12-15T14:55:00Z") / 1000;
  it("uses today's session from the open until today's closes are stored", () => {
    expect(shouldUseLiveMovers(open, "2026-12-14")).toBe(true);
    expect(shouldUseLiveMovers(new Date("2026-12-15T21:30:00Z"), "2026-12-14")).toBe(true);
    expect(shouldUseLiveMovers(new Date("2026-12-15T23:30:00Z"), "2026-12-15")).toBe(false);
    expect(shouldUseLiveMovers(new Date("2026-12-15T11:00:00Z"), "2026-12-14")).toBe(false);
    expect(shouldUseLiveMovers(new Date("2026-12-12T16:00:00Z"), "2026-12-11")).toBe(false);
  });
  it("keeps only tracked symbols that traded today, strongest first", () => {
    const quotes = [
      { symbol: "ZZZZ", regularMarketPrice: 5, regularMarketChangePercent: 40, regularMarketTime: t },
      { symbol: "AAPL", regularMarketPrice: 200, regularMarketChangePercent: 3.456, regularMarketTime: t },
      { symbol: "NVDA", regularMarketPrice: 150, regularMarketChangePercent: 6, regularMarketTime: t },
      { symbol: "MSFT", regularMarketPrice: 400, regularMarketChangePercent: 9, regularMarketTime: t - 86400 },
    ];
    expect(pickLiveMovers(quotes, new Set(["AAPL", "NVDA", "MSFT"]), open, "gainer")).toEqual([
      { symbol: "NVDA", close: 150, change: 6, asOf: "2026-12-15" },
      { symbol: "AAPL", close: 200, change: 3.46, asOf: "2026-12-15" },
    ]);
  });
});

describe("clickable column sorting", () => {
  const sizes = { MSFT: 3e12, AAPL: 4e12 };
  const symbols = (search: Parameters<typeof getMarketPage>[0]) => getMarketPage(search, undefined, sizes, { MSFT: 30, AAPL: -4 }).rows.map((r) => r.symbol);
  it("keeps tab defaults until a header is clicked", () => {
    expect(nextSort({}, "ytd")).toEqual({ sort: "ytd", dir: "asc" });
    expect(nextSort({ type: "dow30" }, "ytd")).toEqual({ sort: "ytd", dir: "desc" });
    expect(nextSort({ type: "dow30" }, "symbol")).toEqual({ sort: "symbol", dir: "asc" });
    expect(nextSort({ sort: "symbol", dir: "asc" }, "symbol")).toEqual({ sort: "symbol", dir: "desc" });
  });
  it("sorts by the clicked column in both directions with unknown values last", () => {
    expect(symbols({ type: "dow30", sort: "ytd" }).slice(0, 2)).toEqual(["MSFT", "AAPL"]);
    expect(symbols({ type: "dow30", sort: "size", dir: "asc" }).slice(0, 2)).toEqual(["MSFT", "AAPL"]);
    expect(symbols({ type: "dow30", sort: "ytd", dir: "asc" }).slice(0, 2)).toEqual(["AAPL", "MSFT"]);
    const bySymbol = symbols({ type: "dow30", sort: "symbol" });
    expect(bySymbol).toEqual([...bySymbol].sort());
    const descending = symbols({ type: "dow30", sort: "symbol", dir: "desc" });
    expect(descending).toEqual([...descending].sort().reverse());
    expect(descending[0]! > bySymbol[0]!).toBe(true);
  });
});

describe("live quotes on visible rows", () => {
  const asset = { ...ASSETS[0]!, price: 110, change: 1, ytd: 10 };
  const now = new Date("2026-12-15T15:00:00Z");
  it("shows the live price and Today %, and recomputes YTD from the prior-year close", () => {
    const row = withLiveQuote(asset, { price: 120, change: 9.09, time: Date.parse("2026-12-15T14:55:00Z") / 1000 }, now);
    expect(row.price).toBe(120);
    expect(row.change).toBe(9.09);
    expect(row.ytd).toBeCloseTo(20, 6);
  });
  it("keeps the stored close when there is no quote from today's session", () => {
    expect(withLiveQuote(asset, undefined, now)).toBe(asset);
    expect(withLiveQuote(asset, { price: 120, change: 9.09, time: Date.parse("2026-12-14T20:55:00Z") / 1000 }, now)).toBe(asset);
  });
});
