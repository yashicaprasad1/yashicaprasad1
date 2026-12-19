import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export function useCurrentUser() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setUser(data.session?.user ?? null); });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  return user;
}

export function useUserId() {
  const user = useCurrentUser();
  return user === undefined ? undefined : user?.id ?? null;
}

export function useWatchlist() {
  const userId = useUserId();
  const qc = useQueryClient();
  const key = ["watchlist", userId] as const;
  const query = useQuery({
    queryKey: key,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("watchlist_items").select("symbol, created_at").order("created_at", { ascending: false });
      if (error) throw error;
      return data.map((r) => r.symbol);
    },
  });
  const toggle = useMutation({
    mutationFn: async (symbol: string) => {
      const saved = query.data?.includes(symbol);
      const { error } = saved
        ? await supabase.from("watchlist_items").delete().eq("symbol", symbol)
        : await supabase.from("watchlist_items").insert({ symbol });
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["watchlist"] }),
  });
  return { userId, symbols: query.data ?? [], isLoading: query.isLoading, toggle };
}
