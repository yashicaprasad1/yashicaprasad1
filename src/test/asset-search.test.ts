import { describe, expect, it } from "vitest";
import { searchAssets } from "@/lib/asset-search";

describe("global asset search", () => {
  it("ranks an exact symbol first without requiring case-sensitive input", () => {
    expect(searchAssets("aapl")[0]?.symbol).toBe("AAPL");
  });

  it("finds assets by company or fund name", () => {
    expect(searchAssets("Apple Inc.").some((asset) => asset.symbol === "AAPL")).toBe(true);
    expect(searchAssets("Vanguard 500 Index").some((asset) => asset.symbol === "VFIAX")).toBe(true);
  });

  it("returns no results for an empty query and respects the result limit", () => {
    expect(searchAssets("  ")).toEqual([]);
    expect(searchAssets("a", 5)).toHaveLength(5);
  });
});
