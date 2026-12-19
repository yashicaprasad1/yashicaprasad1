import { describe, expect, it } from "vitest";

import {
  COMPARISON_CSV_HEADERS,
  comparisonCsv,
  comparisonFilename,
  type ComparisonExportRow,
} from "@/lib/export-comparison-csv";
import type { Candle } from "@/lib/candles";

const points = (pairs: [string, number][]): Candle[] =>
  pairs.map(([date, close]) => ({ date, close }));

const nvda: ComparisonExportRow = {
  symbol: "NVDA",
  points: points([
    ["2026-12-01", 100],
    ["2026-12-02", 110],
    ["2026-12-03", 121],
    ["2026-12-04", 133.1],
  ]),
  profile: {
    sector: "Technology",
    marketCap: 3.1e12,
    peRatio: 45.5,
    dividendYield: 0.02,
    updatedAt: "2026-12-04T18:00:00Z",
  },
};

describe("comparison CSV export", () => {
  it("writes a header line then one line per selected stock", () => {
    const csv = comparisonCsv([nvda]);
    const lines = csv.trimEnd().split("\r\n");

    expect(lines).toHaveLength(2);
    expect(lines[0]?.startsWith(COMPARISON_CSV_HEADERS.join(","))).toBe(true);
    expect(COMPARISON_CSV_HEADERS).toContain("All available history %");
  });

  it("keeps the figures shown on the page and the periods with enough history", () => {
    const cells = comparisonCsv([nvda]).trimEnd().split("\r\n")[1]?.split(",");
    if (!cells) throw new Error("Missing export row");

    expect(cells).toHaveLength(COMPARISON_CSV_HEADERS.length + 6);
    expect(cells.slice(0, 9)).toEqual([
      "NVDA",
      "NVIDIA Corp.",
      "Technology",
      "3.10T",
      "45.50",
      "0.02",
      "133.10",
      "2026-12-04",
      "2026-12-04",
    ]);
    expect(cells[9]).toBe("10.00");
    expect(cells.slice(10, 19).every((c) => c === "")).toBe(true);
    expect(cells[19]).toBe("33.10");
  });

  it("leaves missing company figures and short histories empty instead of a dash", () => {
    const sparse: ComparisonExportRow = {
      symbol: "NVDA",
      points: points([
        ["2026-12-03", 100],
        ["2026-12-04", 102],
      ]),
      profile: null,
    };
    const cells = comparisonCsv([sparse]).trimEnd().split("\r\n")[1]?.split(",");
    if (!cells) throw new Error("Missing export row");

    expect(cells).toHaveLength(COMPARISON_CSV_HEADERS.length + 6);
    expect(cells.slice(2, 6)).toEqual(["", "", "", ""]);
    expect(cells[8]).toBe("");
    expect(cells[9]).toBe("2.00");
    expect(cells[19]).toBe("2.00");
  });

  it("names the file after the export date", () => {
    expect(comparisonFilename(new Date("2026-12-06T19:10:00Z"))).toBe(
      "yashfin-comparison-2026-12-06.csv",
    );
  });

  it("adds CAGR and stored calendar-year columns, leaving missing history empty", () => {
    const withReturns: ComparisonExportRow = {
      ...nvda,
      profile: nvda.profile && { ...nvda.profile, cagr: { 1: 20, 2: 15.5, 3: null, 5: null, 10: null }, annualReturns: { "2024": 171.2, "2025": 38.9, YTD: 12.34, as_of: "2026-12-04" } },
    };
    const lines = comparisonCsv([withReturns, nvda]).trimEnd().split("\r\n");
    const header = lines[0]?.split(",") ?? [];
    const row = lines[1]?.split(",") ?? [];
    const other = lines[2]?.split(",") ?? [];
    expect(header.slice(-8)).toEqual(["CAGR 1Y %", "CAGR 2Y %", "CAGR 3Y %", "CAGR 5Y %", "CAGR 10Y %", "Return 2024 %", "Return 2025 %", "Return YTD %"]);
    expect(row.slice(-8)).toEqual(["20.00", "15.50", "", "", "", "171.20", "38.90", "12.34"]);
    expect(other.slice(-8)).toEqual(["", "", "", "", "", "", "", ""]);
  });
});
