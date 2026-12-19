import { describe, expect, it } from "vitest";
import {
  bestIndex,
  normalizeSeries,
  normalizeStoredSeries,
  periodReturn,
  periodCutoff,
} from "@/lib/compare";
import { comparisonSymbols } from "@/lib/stock-comparison";
import { getAsset } from "@/lib/market-data";

describe("compare", () => {
  it("normalized series start at 0% for every symbol", () => {
    const apple = getAsset("AAPL");
    const bond = getAsset("BND");
    if (!apple || !bond) throw new Error("Missing test assets");
    const rows = normalizeSeries([apple, bond], 63);
    expect(rows).toHaveLength(64);
    expect(rows[0]).toMatchObject({ AAPL: 0, BND: 0 });
  });
  it("highest return wins", () => {
    expect(bestIndex([5, 12, 3], true)).toBe(1);
  });
  it("lowest expense ratio wins and missing values are skipped", () => {
    expect(bestIndex([0.2, undefined, 0.03], false)).toBe(2);
  });
  it("no highlight with fewer than two values", () => {
    expect(bestIndex([undefined, 4], true)).toBe(-1);
  });
  it("ignores unavailable numeric figures", () => {
    expect(bestIndex([NaN, 4, 10], true)).toBe(2);
    expect(bestIndex([NaN, 4], true)).toBe(-1);
  });
  it("selects valid index stocks without requiring a saved watchlist", () => {
    expect(comparisonSymbols("nvda,AAPL,NVDA,SPY,INVALID,JPM")).toEqual(["NVDA", "AAPL", "JPM"]);
    expect(comparisonSymbols("")).toEqual([]);
  });
  it("keeps at most six unique stocks", () => {
    expect(comparisonSymbols("AAPL,MSFT,NVDA,JPM,JNJ,AMZN,AMD")).toEqual([
      "AAPL",
      "MSFT",
      "NVDA",
      "JPM",
      "JNJ",
      "AMZN",
    ]);
  });
  const points = [
    { date: "2016-12-04", close: 10 },
    { date: "2021-12-04", close: 20 },
    { date: "2023-12-04", close: 25 },
    { date: "2025-12-04", close: 40 },
    { date: "2025-12-31", close: 50 },
    { date: "2026-06-04", close: 60 },
    { date: "2026-09-04", close: 70 },
    { date: "2026-11-04", close: 80 },
    { date: "2026-11-27", close: 90 },
    { date: "2026-12-03", close: 100 },
    { date: "2026-12-04", close: 110 },
  ];
  it.each([
    ["1D", 10],
    ["1W", (110 / 90 - 1) * 100],
    ["1M", 37.5],
    ["3M", (110 / 70 - 1) * 100],
    ["6M", (110 / 60 - 1) * 100],
    ["YTD", 120],
    ["1Y", 175],
    ["3Y", 340],
    ["5Y", 450],
    ["10Y", 1000],
    ["All", 1000],
  ] as const)("calculates %s cumulative return from saved closes", (range, expected) => {
    expect(periodReturn(points, range)).toBeCloseTo(expected, 8);
  });
  it("does not pretend a recent IPO has ten years of returns", () => {
    expect(periodReturn(points.slice(4), "10Y")).toBeNaN();
    expect(periodReturn([], "1M")).toBeNaN();
  });
  it("clamps calendar months and uses the preceding close for weekends", () => {
    expect(periodCutoff("2026-03-31", "1M")).toBe("2026-02-28");
    expect(
      periodReturn(
        [
          { date: "2026-02-27", close: 100 },
          { date: "2026-03-31", close: 125 },
        ],
        "1M",
      ),
    ).toBe(25);
  });
  it("charts real price returns on actual dates instead of sample curves", () => {
    const rows = normalizeStoredSeries(
      [
        { symbol: "AAPL", points },
        {
          symbol: "NVDA",
          points: points.map((p) => ({ ...p, close: p.date === "2026-12-04" ? 120 : p.close })),
        },
      ],
      "1M",
    );
    expect(rows[0]).toMatchObject({ date: "2026-11-04", AAPL: 0, NVDA: 0 });
    expect(rows.at(-1)).toMatchObject({ date: "2026-12-04", AAPL: 37.5, NVDA: 50 });
  });
});
