import { ASSETS, type Asset } from "@/lib/market-data";

/** Rank exact symbols first, then symbol and company-name matches. */
export function searchAssets(query: string, limit = 8): Asset[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  return ASSETS.map((asset) => {
    const symbol = asset.symbol.toLowerCase();
    const name = asset.name.toLowerCase();
    const rank = symbol === needle
      ? 0
      : symbol.startsWith(needle)
        ? 1
        : name.startsWith(needle)
          ? 2
          : symbol.includes(needle)
            ? 3
            : name.includes(needle)
              ? 4
              : null;
    return rank === null ? null : { asset, rank };
  })
    .filter((match): match is { asset: Asset; rank: number } => match !== null)
    .sort((a, b) => a.rank - b.rank || a.asset.symbol.localeCompare(b.asset.symbol))
    .slice(0, limit)
    .map((match) => match.asset);
}
