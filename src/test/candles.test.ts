import { describe, expect, it } from "vitest";
import { calculateCagr, sliceRange } from "@/lib/candles";

const c = (closes: number[]) => closes.map((close, i) => ({ date: `2020-01-${String(i + 1).padStart(2, "0")}`, close }));

describe("sliceRange", () => {
  it("measures change from the close N trading days ago to the latest close", () => {
    const r = sliceRange(c([50, 100, 110, 120, 150]), 3);
    expect(r.points.map((p) => p.close)).toEqual([100, 110, 120, 150]);
    expect(r.change).toBeCloseTo(50);
  });
  it("uses all history when the range is longer than what is stored", () => {
    expect(sliceRange(c([10, 20]), 2520).change).toBeCloseTo(100);
  });
});

describe("calculateCagr", () => {
  it("computes annualized growth for multi-year spans", () => {
    const cagr = calculateCagr([
      { date: "2020-01-02", close: 100 },
      { date: "2024-01-02", close: 200 },
    ]);
    expect(cagr).not.toBeNull();
    expect(cagr!).toBeCloseTo(18.92, 1);
  });

  it("returns null for spans of 1 year or less", () => {
    expect(calculateCagr([
      { date: "2025-01-02", close: 100 },
      { date: "2025-12-31", close: 150 },
    ])).toBeNull();
  });

  it("returns null when prices are non-positive or missing", () => {
    expect(calculateCagr([])).toBeNull();
    expect(calculateCagr([
      { date: "2020-01-02", close: 0 },
      { date: "2024-01-02", close: 100 },
    ])).toBeNull();
  });
});
