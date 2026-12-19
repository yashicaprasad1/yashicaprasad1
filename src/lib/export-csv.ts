import { TYPE_LABEL, type Asset } from "@/lib/market-data";

export const CSV_HEADERS = [
  "Symbol",
  "Name",
  "Type",
  "Sector",
  "Price",
  "Change %",
  "YTD %",
  "1-Year %",
  "Dividend Yield %",
  "P/E",
  "Expense Ratio %",
  "Size",
];

/** Quote a field only when it contains a comma, a quote or a line break. */
export function csvCell(value: string | number | undefined): string {
  if (value === undefined || value === null || value === "") return "";
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function finite(n: number | undefined, digits: number): string | undefined {
  return n !== undefined && Number.isFinite(n) ? n.toFixed(digits) : undefined;
}

function row(a: Asset): string {
  return [
    a.symbol,
    a.name,
    TYPE_LABEL[a.type],
    a.sector,
    finite(a.price, 2),
    finite(a.change, 2),
    finite(a.ytd, 2),
    finite(a.oneYear, 2),
    finite(a.dividendYield, 2),
    finite(a.peRatio, 2),
    finite(a.expenseRatio, 3),
    a.marketCap ?? a.aum,
  ].map(csvCell).join(",");
}

/** Spreadsheet-ready CSV: header line plus one line per saved asset. */
export function watchlistCsv(assets: Asset[]): string {
  const lines = [CSV_HEADERS.map(csvCell).join(","), ...assets.map(row)];
  return `${lines.join("\r\n")}\r\n`;
}

/** yashfin-watchlist-2026-11-29.csv */
export function exportFilename(date: Date = new Date()): string {
  return `yashfin-watchlist-${date.toISOString().slice(0, 10)}.csv`;
}
