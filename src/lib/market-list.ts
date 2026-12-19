import { ASSETS, type Asset, type AssetType } from "./market-data";
import { DOW30_SYMBOLS, NASDAQ100_SYMBOLS } from "./constituents";
import { SP500_SYMBOLS } from "./sp500";
import { fmtMarketCap, returnSince } from "./profile-format";
import type { CompanyProfile } from "./profiles.functions";
import { hasRealHistory } from "./candles";
import type { Candle } from "./candles";
import { nyDate } from "./market-hours";

export const PAGE_SIZE = 50;
export type MarketFilter = "all" | AssetType | "dow30" | "sp500";
export type MarketSort = "symbol" | "ytd" | "size";
export type SortDir = "asc" | "desc";
export interface MarketSearch {
  type?: MarketFilter | undefined;
  page?: number | undefined;
  q?: string | undefined;
  sort?: MarketSort | undefined;
  dir?: SortDir | undefined;
}

const naturalDir = (sort: MarketSort): SortDir => (sort === "symbol" ? "asc" : "desc");
/** The sort in effect: the clicked column, else YTD on All and size on every other tab. */
export function marketSort(search: MarketSearch): { sort: MarketSort; dir: SortDir } {
  const sort = search.sort ?? (!search.type || search.type === "all" ? "ytd" : "size");
  return { sort, dir: search.dir ?? naturalDir(sort) };
}
/** Clicking the active column flips its direction; another column starts A–Z for Symbol and highest first for YTD and Size. */
export function nextSort(search: MarketSearch, column: MarketSort): { sort: MarketSort; dir: SortDir } {
  const current = marketSort(search);
  return { sort: column, dir: current.sort === column ? (current.dir === "asc" ? "desc" : "asc") : naturalDir(column) };
}

export function validateMarketSearch(s: Record<string, unknown>): MarketSearch {
  const type = s["type"];
  const page = Number(s["page"]);
  const q = typeof s["q"] === "string" ? s["q"].slice(0, 100) : "";
  const sort = s["sort"];
  const dir = s["dir"];
  return {
    ...(sort === "symbol" || sort === "ytd" || sort === "size" ? { sort } : {}),
    ...(dir === "asc" || dir === "desc" ? { dir } : {}),
    ...(type === "stock" || type === "dow30" || type === "sp500" || type === "etf" || type === "fund" ? { type } : {}),
    ...(Number.isSafeInteger(page) && page > 1 && page <= 1000 ? { page } : {}),
    ...(q ? { q } : {}),
  };
}

/** Default order: All by YTD return, every other tab by size (market cap or fund assets), highest first. A clicked column overrides it; unknown values stay last in either direction, ties by symbol. */
export function getMarketPage(
  search: MarketSearch,
  assets = ASSETS,
  sizes: Record<string, number> = {},
  ytd: Record<string, number> = {},
) {
  const { sort, dir } = marketSort(search);
  const rank = sort === "ytd" ? ytd : sizes;
  const sign = dir === "asc" ? 1 : -1;
  const compare = (a: Asset, b: Asset) => {
    if (sort === "symbol") return sign * a.symbol.localeCompare(b.symbol);
    const x = rank[a.symbol],
      y = rank[b.symbol];
    if (x === undefined || y === undefined)
      return (x === undefined ? 1 : 0) - (y === undefined ? 1 : 0) || a.symbol.localeCompare(b.symbol);
    return sign * (x - y) || a.symbol.localeCompare(b.symbol);
  };
  const needle = (search.q ?? "").trim().toLowerCase();
  const matches = assets
    .filter((a) => {
      const member =
        search.type === "stock"
          ? (NASDAQ100_SYMBOLS as readonly string[]).includes(a.symbol)
          : search.type === "dow30"
            ? (DOW30_SYMBOLS as readonly string[]).includes(a.symbol)
            : search.type === "sp500"
              ? SP500_SYMBOLS.includes(a.symbol)
              : !search.type || search.type === "all" || a.type === search.type;
      return member && (!needle || `${a.symbol} ${a.name}`.toLowerCase().includes(needle));
    })
    .sort(compare);
  const pages = Math.max(1, Math.ceil(matches.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, search.page ?? 1), pages);
  const start = (page - 1) * PAGE_SIZE;
  return { rows: matches.slice(start, start + PAGE_SIZE), total: matches.length, pages, page, start };
}

export interface MarketSnapshot {
  price: number;
  change: number;
  ytd: number;
  asOf: string;
  points: Candle[];
  oneYear?: number;
  profile?: CompanyProfile | null;
}
export function summarizeCandles(points: Candle[]): MarketSnapshot | undefined {
  const latest = points.at(-1);
  if (!latest) return undefined;
  const prev = points.at(-2);
  const year = latest.date.slice(0, 4);
  const base = points.filter((p) => p.date < `${year}-01-01`).at(-1);
  const yearAgo = new Date(`${latest.date}T00:00:00Z`);
  yearAgo.setUTCFullYear(yearAgo.getUTCFullYear() - 1);
  return {
    oneYear: returnSince(points, yearAgo.toISOString().slice(0, 10)),
    price: latest.close,
    change: prev && prev.close > 0 ? (latest.close / prev.close - 1) * 100 : NaN,
    ytd: base && base.close > 0 ? (latest.close / base.close - 1) * 100 : NaN,
    asOf: latest.date,
    points: points.slice(-61),
  };
}

export function withSnapshot(asset: Asset, snapshot?: MarketSnapshot): Asset {
  if (!hasRealHistory(asset.symbol)) return asset;
  const profile = snapshot?.profile;
  return {
    ...asset,
    price: snapshot?.price ?? NaN,
    change: snapshot?.change ?? NaN,
    ytd: snapshot?.ytd ?? NaN,
    oneYear: snapshot?.oneYear ?? NaN,
    sector: profile?.sector ?? "—",
    ...(asset.type === "stock" ? { marketCap: fmtMarketCap(profile?.marketCap) } : { aum: fmtMarketCap(profile?.aum) }),
    ...(profile?.expenseRatio != null ? { expenseRatio: profile.expenseRatio } : {}),
    peRatio: profile?.peRatio ?? NaN,
    dividendYield: profile?.dividendYield ?? NaN,
    description: profile?.description ?? asset.description,
  };
}

/** Overlays a quote from today's New York session: live price and Today %, and YTD recomputed against the same prior-year close the stored YTD used. Older quotes are ignored. */
export function withLiveQuote(
  asset: Asset,
  quote: { price: number; change: number; time: number } | undefined,
  now: Date,
): Asset {
  if (!quote || nyDate(new Date(quote.time * 1000)) !== nyDate(now)) return asset;
  const base = asset.price > 0 && Number.isFinite(asset.ytd) ? asset.price / (1 + asset.ytd / 100) : NaN;
  return {
    ...asset,
    price: quote.price,
    change: quote.change,
    ytd: base > 0 ? (quote.price / base - 1) * 100 : asset.ytd,
  };
}
