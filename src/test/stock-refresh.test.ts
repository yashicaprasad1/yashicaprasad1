import { describe, expect, it } from "vitest";
import { stockBatches } from "../lib/stock-refresh";
import { REAL_HISTORY_SYMBOLS } from "../lib/candles";

describe("stock refresh coverage", () => {
  it("refreshes every index ticker in alphabetical groups of 10", () => {
    const batches = stockBatches();
    expect(batches.flat()).toEqual([...REAL_HISTORY_SYMBOLS].sort());
    expect(new Set(batches.flat()).size).toBe(batches.flat().length);
    expect(batches[0]?.length).toBe(10);
    expect(batches.every((b) => b.length <= 10)).toBe(true);
    expect(batches.flat()[0]).toBe("A");
  });
});
