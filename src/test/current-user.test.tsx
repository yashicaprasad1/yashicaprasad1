import { cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useCurrentUser } from "@/hooks/use-watchlist";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: {
    getSession: vi.fn().mockResolvedValue({ data: { session: { user: { id: "user-1", email: "investor@example.com", user_metadata: { name: "Investor" } } } } }),
    onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
  } },
}));

afterEach(cleanup);

it("provides the signed-in email instead of a profile name for the account control", async () => {
  const { result } = renderHook(useCurrentUser);
  await waitFor(() => expect(result.current?.email).toBe("investor@example.com"));
});