import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("keeps investingUS behind the sign-in layout", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/investingUS");
    expect(matches.at(-1)?.routeId).toBe("/_authenticated/investingUS");
    expect(matches.map((m) => m.routeId)).toContain("/_authenticated");
  });
  it("keeps the admin area behind the sign-in layout", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/admin");
    expect(matches.at(-1)?.routeId).toBe("/_authenticated/admin");
    expect(matches.map((m) => m.routeId)).toContain("/_authenticated");
  });
  it("makes stock comparison accessible without a sign-in layout", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/compare");
    expect(matches.at(-1)?.routeId).toBe("/compare");
    expect(matches.map((m) => m.routeId)).not.toContain("/_authenticated");
  });
});
