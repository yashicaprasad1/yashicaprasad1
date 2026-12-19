import { createServerFn } from "@tanstack/react-start";

export interface IndexQuote { name: string; value: number; change: number; live: boolean; time: number; unit: "" | "%" | "$" }

/** Quotes for the header bar; an instrument with neither a live quote nor a sample figure is left out. */
export const getLiveIndices = createServerFn({ method: "GET" }).handler(async (): Promise<IndexQuote[]> => {
  const { INDEX_SYMBOLS, fetchIndexQuote } = await import("./indices.server");
  const { INDICES } = await import("./market-data");
  const all = await Promise.all(INDEX_SYMBOLS.map(async (s): Promise<IndexQuote | null> => {
    try {
      const q = await fetchIndexQuote(s.symbol);
      return { name: s.name, value: q.price, change: q.change, live: true, time: q.time, unit: s.unit };
    } catch (e) {
      console.error("index quote", s.symbol, e);
      const fb = INDICES.find((i) => i.name === s.name);
      return fb ? { name: s.name, value: fb.value, change: fb.change, live: false, time: 0, unit: s.unit } : null;
    }
  }));
  return all.filter((q): q is IndexQuote => q !== null);
});
