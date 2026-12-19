import { describe, expect, it } from "vitest";

import { ASSETS, getAsset } from "@/lib/market-data";
import { CSV_HEADERS, csvCell, exportFilename, watchlistCsv } from "@/lib/export-csv";

describe("watchlist CSV export", () => {
  it("writes a header line then one line per saved symbol", () => {
    const aapl = getAsset("AAPL");
    const bnd = getAsset("BND");
    if (!aapl || !bnd) throw new Error("Missing fixtures");
    const csv = watchlistCsv([aapl, bnd]);
    const lines = csv.trimEnd().split("\r\n");

    expect(lines).toHaveLength(3);
    expect(lines[0]).toBe(CSV_HEADERS.join(","));
    expect(lines[1]).toBe("AAPL,Apple Inc.,Stock,Technology,231.42,1.12,18.60,22.40,0.44,35.10,,3.52T");
    expect(lines[2]).toBe("BND,Vanguard Total Bond Market ETF,ETF,Bonds,72.41,0.06,1.80,5.90,3.62,,0.030,119B");
  });

  it("quotes fields containing a comma and doubles inner quotes", () => {
    expect(csvCell('Vanguard, "Admiral"')).toBe('"Vanguard, ""Admiral"""');
    expect(csvCell("AAPL")).toBe("AAPL");
    expect(csvCell(undefined)).toBe("");
  });

  it("keeps every row the same width as the header", () => {
    const csv = watchlistCsv(ASSETS);
    const lines = csv.trimEnd().split("\r\n");

    expect(lines).toHaveLength(ASSETS.length + 1);
    for (const line of lines) expect(line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)).toHaveLength(CSV_HEADERS.length);
  });

  it("names the file after the export date", () => {
    expect(exportFilename(new Date("2026-11-29T10:36:00Z"))).toBe("yashfin-watchlist-2026-11-29.csv");
  });
});
