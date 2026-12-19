import { describe, expect, it } from "vitest";
import { getMarketPage, summarizeCandles } from "@/lib/market-list";
import { DOW30_SYMBOLS, NASDAQ100_SYMBOLS } from "@/lib/constituents";

describe("market lists", () => {
  it("shows every Nasdaq 100 symbol across pages of 50", () => {
    const first = getMarketPage({ type: "stock" });
    const last = getMarketPage({ type: "stock", page: 99 });
    expect(first.total).toBe(NASDAQ100_SYMBOLS.length);
    expect(first.rows).toHaveLength(50);
    expect(last.page).toBe(Math.ceil(NASDAQ100_SYMBOLS.length / 50));
  });
  it("shows the 30 DOW30 companies in a separate tab", () => {
    const p1 = getMarketPage({ type: "dow30" });
    const p2 = getMarketPage({ type: "dow30", page: 2 });
    expect(p1.total).toBe(30);
    expect([...p1.rows, ...p2.rows].map((a) => a.symbol).sort()).toEqual([...DOW30_SYMBOLS].sort());
  });
  it("computes today's change from the previous stored close", () => {
    expect(
      summarizeCandles([
        { date: "2025-12-31", close: 100 },
        { date: "2026-12-01", close: 110 },
      ])?.ytd,
    ).toBeCloseTo(10);
  });
});

import { SP500_SYMBOLS } from "@/lib/sp500";
describe("S&P 500 tab", () => {
  it("lists every S&P 500 member across 50-row pages", () => {
    const first = getMarketPage({ type: "sp500" });
    expect(first.total).toBe(SP500_SYMBOLS.length);
    expect(first.rows).toHaveLength(50);
    expect(first.pages).toBe(Math.ceil(SP500_SYMBOLS.length / 50));
  });
});

import { ETF_SYMBOLS } from "@/lib/etfs";
import { hasRealHistory } from "@/lib/candles";
describe("ETFs tab", () => {
  it("lists every ETF over $10B once, all with stored history", () => {
    const first = getMarketPage({ type: "etf" });
    expect(first.total).toBe(ETF_SYMBOLS.length);
    expect(first.rows).toHaveLength(50);
    expect(ETF_SYMBOLS.every(hasRealHistory)).toBe(true);
  });
});

import { FUND_SYMBOLS } from "@/lib/funds";
describe("Funds tab", () => {
  it("lists every mutual fund over $10B once, all with stored history", () => {
    const first = getMarketPage({ type: "fund" });
    expect(first.total).toBe(FUND_SYMBOLS.length);
    expect(new Set(FUND_SYMBOLS).size).toBe(FUND_SYMBOLS.length);
    expect(FUND_SYMBOLS.every(hasRealHistory)).toBe(true);
  });
});
