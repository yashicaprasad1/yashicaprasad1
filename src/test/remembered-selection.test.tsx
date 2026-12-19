import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRememberedSelection } from "@/hooks/use-remembered-selection";

const session = vi.hoisted(() => ({ userId: null as string | null | undefined }));
vi.mock("@/hooks/use-watchlist", () => ({ useUserId: () => session.userId }));
const formats = ["videos", "articles"] as const;

describe("remembered presentation selections", () => {
  beforeEach(() => { localStorage.clear(); session.userId = null; });
  afterEach(cleanup);

  it("starts News at Yours and Videos without a saved choice", () => {
    const { result } = renderHook(() => [
      useRememberedSelection("news-category", ["yours", "all", "macro"], "yours")[0],
      useRememberedSelection("news-format", formats, "videos")[0],
    ]);
    expect(result.current).toEqual(["yours", "videos"]);
  });

  it("restores the category and format on subsequent visits", () => {
    localStorage.setItem("yashfin-ui:guest:news-category", "all");
    localStorage.setItem("yashfin-ui:guest:news-format", "articles");
    const { result } = renderHook(() => [
      useRememberedSelection("news-category", ["yours", "all"], "yours")[0],
      useRememberedSelection("news-format", formats, "videos")[0],
    ]);
    expect(result.current).toEqual(["all", "articles"]);
  });

  it("explicit Yours overrides and updates a remembered category", () => {
    localStorage.setItem("yashfin-ui:guest:news-category", "all");
    const { result, rerender } = renderHook(({ explicit }: { explicit: "yours" | "all" | undefined }) =>
      useRememberedSelection("news-category", ["yours", "all"] as const, "yours", explicit),
    { initialProps: { explicit: "yours" as "yours" | "all" | undefined } });
    expect(result.current[0]).toBe("yours");
    expect(localStorage.getItem("yashfin-ui:guest:news-category")).toBe("yours");
    rerender({ explicit: undefined });
    expect(result.current[0]).toBe("yours");
  });

  it("remembers formats independently and across all asset symbols", () => {
    const first = renderHook(() => useRememberedSelection("asset-format", formats, "videos"));
    act(() => first.result.current[1]("articles"));
    first.unmount();
    const { result } = renderHook(() => [
      useRememberedSelection("asset-format", formats, "videos")[0],
      useRememberedSelection("compare-format", formats, "videos")[0],
      useRememberedSelection("news-format", formats, "videos")[0],
    ]);
    expect(result.current).toEqual(["articles", "videos", "videos"]);
  });

  it("defaults the asset chart to 1Y and restores a selected range", () => {
    const first = renderHook(() => useRememberedSelection("asset-range", ["252", "1260"], "252"));
    expect(first.result.current[0]).toBe("252");
    act(() => first.result.current[1]("1260"));
    first.unmount();
    const next = renderHook(() => useRememberedSelection("asset-range", ["252", "1260"], "252"));
    expect(next.result.current[0]).toBe("1260");
  });

  it("rejects invalid stored choices", () => {
    localStorage.setItem("yashfin-ui:guest:news-format", "invalid");
    const { result } = renderHook(() => useRememberedSelection("news-format", formats, "videos"));
    expect(result.current[0]).toBe("videos");
  });

  it("isolates accounts and never copies a guest choice into an account", () => {
    localStorage.setItem("yashfin-ui:guest:news-format", "articles");
    session.userId = undefined;
    const { result, rerender } = renderHook(() => useRememberedSelection("news-format", formats, "videos"));
    expect(result.current[0]).toBe("videos");
    session.userId = "investor-a";
    rerender();
    expect(result.current[0]).toBe("videos");
    act(() => result.current[1]("articles"));
    session.userId = "investor-b";
    rerender();
    expect(result.current[0]).toBe("videos");
  });

  it("keeps controls usable when browser storage is unavailable", () => {
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    const { result } = renderHook(() => useRememberedSelection("asset-format", formats, "videos"));
    act(() => result.current[1]("articles"));
    expect(result.current[0]).toBe("articles");
    get.mockRestore();
    set.mockRestore();
  });
});