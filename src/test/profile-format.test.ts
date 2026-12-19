import { describe, expect, it } from "vitest";
import { getAsset } from "../lib/market-data";
import { withSnapshot } from "../lib/market-list";
import { fmtMarketCap, returnSince } from "../lib/profile-format";

describe("stored stock details", () => {
  it("computes YTD from the closing candle before the year starts", () => {
    expect(returnSince([{ date: "2025-12-31", close: 100 }, { date: "2026-01-02", close: 110 }, { date: "2026-12-04", close: 125 }], "2026-01-01")).toBe(25);
  });
  it("computes one-year return from the prior year's closing candle", () => {
    expect(returnSince([{ date: "2025-12-03", close: 50 }, { date: "2025-12-05", close: 100 }, { date: "2026-12-04", close: 75 }], "2025-12-04")).toBe(50);
  });
  it("does not invent returns for recent listings with no baseline", () => {
    expect(returnSince([{ date: "2026-06-01", close: 100 }], "2025-12-04")).toBeNaN();
  });
  it("replaces sample fundamentals with stored company figures", () => {
    const asset = getAsset("ADBE");
    if (!asset) throw new Error("Missing stock fixture");
    const updated = withSnapshot(asset, { price: 218.6, change: 0.36, ytd: -37.54, oneYear: -33.5, asOf: "2026-12-04", points: [], profile: { sector: "Technology", industry: "Software", marketCap: 85079121920, peRatio: 12.205472, dividendYield: 0, description: "Adobe", updatedAt: "2026-12-05T00:00:00Z" } });
    expect(updated.price).toBe(218.6);
    expect(updated.peRatio).toBe(12.205472);
    expect(updated.dividendYield).toBe(0);
    expect(updated.marketCap).toBe("85.1B");
  });
  it("does not fall back to sample fundamentals when real figures are unavailable", () => {
    const asset = getAsset("AAPL");
    if (!asset) throw new Error("Missing stock fixture");
    const updated = withSnapshot(asset);
    expect(updated.price).toBeNaN();
    expect(updated.peRatio).toBeNaN();
    expect(updated.dividendYield).toBeNaN();
  });
  it("formats real market capitalizations", () => {
    expect(fmtMarketCap(5040000000000)).toBe("5.04T");
    expect(fmtMarketCap(null)).toBe("—");
  });
});
