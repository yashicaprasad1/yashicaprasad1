import { REAL_HISTORY_SYMBOLS } from "./candles";

/** Alphabetical, deduplicated groups keep refresh calls small and repeatable. */
export function stockBatches(symbols: readonly string[] = REAL_HISTORY_SYMBOLS): string[][] {
  const sorted = [...new Set(symbols)].sort();
  return Array.from({ length: Math.ceil(sorted.length / 10) }, (_, i) => sorted.slice(i * 10, i * 10 + 10));
}
