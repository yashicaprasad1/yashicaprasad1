import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserId } from "@/hooks/use-watchlist";

/** Symbols the signed-in investor currently holds in investingUS; empty for guests. */
export function useHoldings(): Set<string> {
  const userId = useUserId();
  const query = useQuery({
    queryKey: ["paper-holdings", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("paper_positions").select("symbol").gt("quantity", 0);
      if (error) throw error;
      return data.map((r) => r.symbol);
    },
  });
  return new Set(query.data ?? []);
}
