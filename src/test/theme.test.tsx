import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ThemeProvider, useTheme } from "@/components/ThemeProvider";

describe("Theme preference", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => cleanup());

  it("toggles from dark to light and back", async () => {
    const { result } = renderHook(useTheme, { wrapper: ThemeProvider });
    expect(result.current.theme).toBe("dark");
    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe("light");
    await waitFor(() => expect(localStorage.getItem("yashfin-theme")).toBe("light"));
    act(() => result.current.toggleTheme());
    expect(result.current.theme).toBe("dark");
  });

  it("restores the saved light preference", () => {
    localStorage.setItem("yashfin-theme", "light");
    const { result } = renderHook(useTheme, { wrapper: ThemeProvider });
    expect(result.current.theme).toBe("light");
  });
});