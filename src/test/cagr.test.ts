import { describe, expect, it } from "vitest";
import { annualDisplayKeys, calendarReturns, rollingCagr } from "@/lib/cagr";

describe("rolling CAGR", () => {
  it("annualizes from the close a calendar lookback before the latest close", () => {
    const pts = [{ date: "2021-12-10", close: 100 }, { date: "2023-12-11", close: 150 }, { date: "2026-12-11", close: 200 }];
    expect(rollingCagr(pts, 5)).toBeCloseTo((Math.pow(2, 365.25 / 1827) - 1) * 100, 6);
    expect(rollingCagr(pts, 3)).toBeCloseTo((Math.pow(200 / 150, 365.25 / 1096) - 1) * 100, 6);
  });
  it("is null when history is shorter than the horizon", () => {
    const pts = [{ date: "2022-06-01", close: 100 }, { date: "2026-12-11", close: 200 }];
    expect(rollingCagr(pts, 10)).toBeNull();
    expect(rollingCagr(pts, 5)).toBeNull();
  });
});

describe("calendar returns", () => {
  const pts = [
    { date: "2023-12-29", close: 100 }, { date: "2024-12-31", close: 120 },
    { date: "2025-12-31", close: 90 }, { date: "2026-12-10", close: 99 },
  ];
  it("computes completed years and cumulative YTD from the prior year's last close", () => {
    expect(calendarReturns(pts)).toEqual({ "2024": 20, "2025": -25, YTD: 10, as_of: "2026-12-10" });
  });
  it("keeps stored completed years instead of overwriting them", () => {
    expect(calendarReturns(pts, { "2024": 19.5, YTD: 1, as_of: "x" })["2024"]).toBe(19.5);
  });
  it("omits years before the listing", () => {
    expect(calendarReturns(pts.slice(2))).toEqual({ YTD: 10, as_of: "2026-12-10" });
  });
});

describe("annual return display order", () => {
  it("puts year to date first, then completed years newest first", () => {
    expect(annualDisplayKeys({ "2024": 20, "2025": -25, YTD: 10, as_of: "2026-12-10" })).toEqual(["YTD", "2025", "2024"]);
  });
  it("drops year to date when it has no value and ignores the as_of marker", () => {
    expect(annualDisplayKeys({ "2024": 20, "2025": -25, as_of: "2026-12-10" })).toEqual(["2025", "2024"]);
    expect(annualDisplayKeys({ "2024": 20, YTD: "pending", as_of: "2026-12-10" })).toEqual(["2024"]);
  });
});
