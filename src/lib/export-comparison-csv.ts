import { csvCell } from "@/lib/export-csv";
import { RANGES, periodReturn, type RangeKey } from "@/lib/compare";
import type { Candle } from "@/lib/candles";
import { fmtMarketCap } from "@/lib/profile-format";
import { getAsset } from "@/lib/market-data";
import { CAGR_YEARS, annualValue, annualYears, type AnnualReturns, type Cagr } from "@/lib/cagr";

/** One column per period shown in the comparison table, in the page's order. */
export const COMPARISON_PERIODS = Object.keys(RANGES) as RangeKey[];

const periodLabel = (r: RangeKey) => (r === "All" ? "All available history" : r);

/** The fields the comparison page shows, as loaded from stored candles and profiles. */
export interface ComparisonExportRow {
  symbol: string;
  points: Candle[];
  profile: {
    sector: string | null;
    marketCap: number | null;
    peRatio: number | null;
    dividendYield: number | null;
    updatedAt: string;
    cagr?: Cagr;
    annualReturns?: AnnualReturns | null;
  } | null;
}

export const COMPARISON_CSV_HEADERS = [
  "Symbol",
  "Name",
  "Sector",
  "Market cap",
  "P/E ratio",
  "Dividend yield %",
  "Latest close",
  "Close date",
  "Company figures as of",
  ...COMPARISON_PERIODS.map((r) => `${periodLabel(r)} %`),
];

function fixed(value: number | null | undefined, digits: number): string | undefined {
  return value !== null && value !== undefined && Number.isFinite(value)
    ? value.toFixed(digits)
    : undefined;
}

function marketCapText(value: number | null | undefined): string | undefined {
  return value !== null && value !== undefined && Number.isFinite(value) && value > 0
    ? fmtMarketCap(value)
    : undefined;
}

function cells(row: ComparisonExportRow): (string | undefined)[] {
  const last = row.points.at(-1);
  return [
    row.symbol,
    getAsset(row.symbol)?.name,
    row.profile?.sector ?? undefined,
    marketCapText(row.profile?.marketCap),
    fixed(row.profile?.peRatio, 2),
    fixed(row.profile?.dividendYield, 2),
    fixed(last?.close, 2),
    last?.date,
    row.profile ? row.profile.updatedAt.slice(0, 10) : undefined,
    ...COMPARISON_PERIODS.map((r) => fixed(periodReturn(row.points, r), 2)),
  ];
}

export const CAGR_CSV_HEADERS = CAGR_YEARS.map((y) => `CAGR ${y}Y %`);

/** Header row: base figures, CAGR columns, then every stored calendar year and YTD. */
export function comparisonHeaders(rows: ComparisonExportRow[]): string[] {
  const years = annualYears(rows.map((r) => r.profile?.annualReturns));
  return [...COMPARISON_CSV_HEADERS, ...CAGR_CSV_HEADERS, ...years.map((y) => `Return ${y} %`), "Return YTD %"];
}

/** Spreadsheet-ready CSV: header line plus one line per selected stock. */
export function comparisonCsv(rows: ComparisonExportRow[]): string {
  const years = annualYears(rows.map((r) => r.profile?.annualReturns));
  const extra = (r: ComparisonExportRow) => [
    ...CAGR_YEARS.map((y) => fixed(r.profile?.cagr?.[y], 2)),
    ...[...years, "YTD"].map((y) => fixed(annualValue(r.profile?.annualReturns, y), 2)),
  ];
  const lines = [
    comparisonHeaders(rows).map(csvCell).join(","),
    ...rows.map((r) => [...cells(r), ...extra(r)].map(csvCell).join(",")),
  ];
  return `${lines.join("\r\n")}\r\n`;
}

/** yashfin-comparison-2026-12-06.csv */
export function comparisonFilename(date: Date = new Date()): string {
  return `yashfin-comparison-${date.toISOString().slice(0, 10)}.csv`;
}
