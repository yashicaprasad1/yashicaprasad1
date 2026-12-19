export interface PriceHealth { rows: number; latest: string | null; current: number; behind: number; missing: number; issues: { symbol: string; last: string | null }[] }
export interface AdminHealth {
  tracked: number;
  daily: PriceHealth;
  monthly: PriceHealth;
  profiles: { stored: number; missing: number; newest: string | null; oldest: string | null; stale: number; returns_as_of: string | null; without_returns: number; issues: string[] };
  financials: { rows: number; companies: number; newest: string | null };
  accounts: { portfolios: number; orders: number; watchlist_items: number; admins: number };
}
export interface RefreshResult { symbol: string; prices: number | "failed"; details: "ok" | "failed" }
export const REFRESH_RANGES = [{ value: "5d", label: "Last 5 days" }, { value: "1y", label: "Last year" }, { value: "10y", label: "Last 10 years" }] as const;
