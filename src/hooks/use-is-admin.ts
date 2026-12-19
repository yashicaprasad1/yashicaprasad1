import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserId } from "@/hooks/use-watchlist";

/** Whether the signed-in account is an administrator. Only shows or hides controls; the server checks again. */
export function useIsAdmin(): boolean {
  const userId = useUserId();
  const query = useQuery({
    queryKey: ["is-admin", userId],
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId!, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });
  return !!userId && query.data === true;
}
