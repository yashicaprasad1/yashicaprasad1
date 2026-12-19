import { useEffect, useState } from "react";
import { useUserId } from "./use-watchlist";

/** Presentation-only preferences: account-scoped and read after hydration. */
export function useRememberedSelection<T extends string>(
  name: string,
  choices: readonly T[],
  fallback: T,
  explicit?: T,
) {
  const userId = useUserId();
  const key = userId === undefined ? null : `yashfin-ui:${userId ?? "guest"}:${name}`;
  const [saved, setSaved] = useState<{ key: string; value: T } | null>(null);
  const choicesKey = choices.join(",");

  useEffect(() => {
    if (!key) return;
    let value = fallback;
    try {
      const stored = localStorage.getItem(key);
      if (stored && choicesKey.split(",").includes(stored)) value = stored as T;
      if (explicit !== undefined) {
        value = explicit;
        localStorage.setItem(key, value);
      }
    } catch { value = explicit ?? fallback; }
    setSaved({ key, value });
  }, [key, choicesKey, fallback, explicit]);

  const value = explicit ?? (saved?.key === key ? saved?.value : undefined) ?? fallback;
  function select(next: T) {
    if (!choices.includes(next)) return;
    if (key) {
      setSaved({ key, value: next });
      try { localStorage.setItem(key, next); } catch { /* The control still works without storage. */ }
    }
  }
  return [value, select] as const;
}