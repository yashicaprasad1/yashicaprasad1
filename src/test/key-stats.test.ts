import { describe, expect, it } from "vitest";
import { pctOfHigh, rangePosition, upsidePct } from "@/lib/key-stats";

describe("key statistics", () => {
  it("places the price proportionally inside a range and clamps outside it", () => {
    expect(rangePosition(100, 200, 150)).toBe(50);
    expect(rangePosition(100, 200, 90)).toBe(0);
    expect(rangePosition(100, 200, 250)).toBe(100);
    expect(rangePosition(null, 200, 150)).toBeNull();
    expect(rangePosition(200, 200, 200)).toBeNull();
  });
  it("reports fair value as upside when the target is above the price and downside when below", () => {
    expect(upsidePct(110, 100)).toBeCloseTo(10);
    expect(upsidePct(90, 100)).toBeCloseTo(-10);
    expect(upsidePct(null, 100)).toBeNull();
  });
  it("expresses the price as a percent of the 52-week high", () => {
    expect(pctOfHigh(200, 181)).toBeCloseTo(90.5);
    expect(pctOfHigh(null, 181)).toBeNull();
  });
});
