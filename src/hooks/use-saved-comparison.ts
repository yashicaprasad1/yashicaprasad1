import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useWatchlist } from "./use-watchlist";
import { comparisonSymbols, defaultComparison, marketCapLeaders } from "@/lib/stock-comparison";
import { RANGES, type RangeKey } from "@/lib/compare";

interface SavedComparison { symbols: string[]; range: RangeKey }
const storageKey = (userId: string | null) => `yashfin-comparison:${userId ?? "guest"}`;

export function readLocalComparison(userId: string | null): SavedComparison | null {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? "null");
    if (!raw || typeof raw !== "object" || !("symbols" in raw) || !("range" in raw)) return null;
    if (!Array.isArray(raw.symbols) || !raw.symbols.every((symbol) => typeof symbol === "string")) return null;
    const symbols = comparisonSymbols(raw.symbols.join(","));
    if (symbols.length < 2 || typeof raw.range !== "string" || !(raw.range in RANGES)) return null;
    return { symbols, range: raw.range as RangeKey };
  } catch { return null; }
}

export function useSavedComparison() {
  const watchlist = useWatchlist();
  const qc = useQueryClient();
  const userId = watchlist.userId;
  const key = ["saved-comparison", userId] as const;
  const saved = useQuery({
    queryKey: key,
    enabled: userId !== undefined,
    queryFn: async (): Promise<SavedComparison | null> => {
      if (!userId) return readLocalComparison(null);
      const { data, error } = await supabase.from("saved_comparisons")
        .select("symbols, range").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data ? { symbols: data.symbols, range: data.range as RangeKey } : readLocalComparison(userId);
    },
  });
  const leaders = useQuery({
    queryKey: ["comparison-market-cap-leaders"],
    enabled: userId !== undefined,
    queryFn: async () => {
      const { data, error } = await supabase.from("company_profiles")
        .select("symbol, market_cap").order("market_cap", { ascending: false, nullsFirst: false }).limit(150);
      if (error) throw error;
      return marketCapLeaders(data);
    },
    staleTime: 5 * 60 * 1000,
  });
  async function save(symbols: string[], range: RangeKey) {
    if (userId === undefined) throw new Error("Sign-in status is still loading.");
    if (symbols.length < 2) return;
    const value = { symbols, range };
    if (userId) {
      const { error } = await supabase.from("saved_comparisons").upsert({
        user_id: userId, ...value, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    }
    try { localStorage.setItem(storageKey(userId), JSON.stringify(value)); }
    catch { if (!userId) throw new Error("Browser storage is unavailable."); }
    qc.setQueryData(key, value);
  }
  return {
    save,
    userId,
    watchlist: watchlist.symbols,
    leaders: leaders.data ?? [],
    ready: userId !== undefined && saved.isSuccess && leaders.isSuccess && (!userId || !watchlist.isLoading),
    error: saved.error ?? leaders.error,
    defaults: defaultComparison(watchlist.symbols, leaders.data ?? [], saved.data?.symbols),
    savedRange: saved.data?.range ?? "1Y",
    retry: () => { void saved.refetch(); void leaders.refetch(); },
  };
}