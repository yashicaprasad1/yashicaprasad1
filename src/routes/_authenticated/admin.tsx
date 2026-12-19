import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { adminRefreshSymbol, getAdminHealth } from "@/lib/admin.functions";
import { REFRESH_RANGES, type PriceHealth, type RefreshResult } from "@/lib/admin";
import { formatFullDate, formatMonth } from "@/lib/date-format";
import { UserThemeControl } from "@/components/UserThemeControl";
import { GlobalSearch } from "@/components/GlobalSearch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const role = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "admin" });
    if (role.data !== true) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Admin | YashInvesting" },
      { name: "description", content: "Data operations for YashInvesting administrators." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Admin | YashInvesting" },
      { property: "og:description", content: "Data operations for YashInvesting administrators." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

const n = (v: number) => v.toLocaleString("en-US");
const day = (v: string | null) => (v ? formatFullDate(v) : "—");

function Stat({ label, value, tone }: { label: string; value: string; tone?: "warn" | undefined }) {
  return <div className="flex justify-between gap-4 py-2 text-sm"><dt className="text-muted-foreground">{label}</dt><dd className={`font-mono tabular-nums ${tone === "warn" ? "text-loss" : ""}`}>{value}</dd></div>;
}

function PriceCard({ title, h, tracked, monthly }: { title: string; h: PriceHealth; tracked: number; monthly?: boolean }) {
  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      <dl className="mt-2 divide-y divide-border">
        <Stat label={monthly ? "Latest stored month" : "Latest stored date"} value={monthly ? (h.latest ? formatMonth(h.latest) : "—") : day(h.latest)} />
        <Stat label="Up to date" value={`${n(h.current)} of ${n(tracked)}`} />
        <Stat label={monthly ? "Behind the latest month" : "Behind the latest date"} value={n(h.behind)} tone={h.behind > 0 ? "warn" : undefined} />
        <Stat label="No prices stored" value={n(h.missing)} tone={h.missing > 0 ? "warn" : undefined} />
        <Stat label="Stored rows (approx.)" value={n(h.rows)} />
      </dl>
    </section>
  );
}

function AdminPage() {
  const qc = useQueryClient();
  const loadHealth = useServerFn(getAdminHealth);
  const refresh = useServerFn(adminRefreshSymbol);
  const health = useQuery({ queryKey: ["admin-health"], queryFn: () => loadHealth(), staleTime: 60 * 1000 });
  const [symbol, setSymbol] = useState("");
  const [range, setRange] = useState<(typeof REFRESH_RANGES)[number]["value"]>("5d");
  const [result, setResult] = useState<RefreshResult | null>(null);
  const run = useMutation({
    mutationFn: (input: { symbol: string; range: typeof range }) => refresh({ data: input }),
    onMutate: () => setResult(null),
    onSuccess: (r) => { setResult(r); void qc.invalidateQueries({ queryKey: ["admin-health"] }); void qc.invalidateQueries({ queryKey: ["stock-detail", r.symbol] }); },
  });
  const submit = (e: FormEvent) => { e.preventDefault(); if (symbol.trim()) run.mutate({ symbol: symbol.trim().toUpperCase(), range }); };
  const h = health.data;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Markets</Link>
          <div className="flex flex-wrap items-center gap-4"><GlobalSearch /><UserThemeControl /></div>
        </div>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div><div className="font-mono text-sm text-primary">ADMIN</div><h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">Data operations</h1><p className="mt-2 text-muted-foreground">Stored market data across the {h ? n(h.tracked) : "tracked"} stocks, ETFs and funds.</p></div>
          <Button variant="outline" onClick={() => void health.refetch()} disabled={health.isFetching}><RefreshCw className={health.isFetching ? "animate-spin" : ""} /> Recheck</Button>
        </div>

        {health.isPending && <p className="mt-8 text-muted-foreground" aria-busy="true">Checking stored data…</p>}
        {health.isError && <p role="alert" className="mt-8 text-loss">The data health report couldn't be loaded. Try Recheck.</p>}
        {h && (
          <>
            <div className="mt-8 grid gap-6 md:grid-cols-2" data-testid="admin-health">
              <PriceCard title="Daily prices" h={h.daily} tracked={h.tracked} />
              <PriceCard title="Monthly prices" h={h.monthly} tracked={h.tracked} monthly />
              <section className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-lg font-semibold">Company & fund details</h2>
                <dl className="mt-2 divide-y divide-border">
                  <Stat label="Stored" value={`${n(h.profiles.stored)} of ${n(h.tracked)}`} />
                  <Stat label="Missing" value={n(h.profiles.missing)} tone={h.profiles.missing > 0 ? "warn" : undefined} />
                  <Stat label="Not refreshed in 10 days" value={n(h.profiles.stale)} tone={h.profiles.stale > 0 ? "warn" : undefined} />
                  <Stat label="Newest refresh" value={day(h.profiles.newest)} />
                  <Stat label="Long-term returns as of" value={day(h.profiles.returns_as_of)} />
                  <Stat label="Without long-term returns" value={n(h.profiles.without_returns)} tone={h.profiles.without_returns > 0 ? "warn" : undefined} />
                </dl>
              </section>
              <section className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-lg font-semibold">Annual financials & accounts</h2>
                <dl className="mt-2 divide-y divide-border">
                  <Stat label="Companies with financials" value={n(h.financials.companies)} />
                  <Stat label="Fiscal years stored" value={n(h.financials.rows)} />
                  <Stat label="Newest financials" value={day(h.financials.newest)} />
                  <Stat label="Paper trading accounts" value={n(h.accounts.portfolios)} />
                  <Stat label="Paper orders" value={n(h.accounts.orders)} />
                  <Stat label="Administrators" value={n(h.accounts.admins)} />
                </dl>
              </section>
            </div>

            <section className="mt-6 rounded-lg border border-border bg-card p-5">
              <h2 className="font-display text-lg font-semibold">Scheduled updates</h2>
              <p className="mt-2 text-sm text-muted-foreground">Daily prices load on weekdays from 22:30 UTC, monthly prices on the 1st of each month, and long-term returns on Fridays. The figures above show what those runs have stored.</p>
            </section>
          </>
        )}

        <section className="mt-6 rounded-lg border border-border bg-card p-5">
          <h2 className="font-display text-lg font-semibold">Refresh one symbol</h2>
          <p className="mt-1 text-sm text-muted-foreground">Reloads prices and company details for a tracked symbol right away.</p>
          <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
            <div><label htmlFor="admin-symbol" className="text-sm font-medium">Symbol</label><Input id="admin-symbol" className="mt-1.5 w-36 font-mono uppercase" value={symbol} onChange={(e) => setSymbol(e.target.value)} maxLength={10} placeholder="AAPL" /></div>
            <div><label htmlFor="admin-range" className="text-sm font-medium">Price history</label><select id="admin-range" value={range} onChange={(e) => setRange(e.target.value as typeof range)} className="mt-1.5 block h-9 rounded-md border border-input bg-background px-3 text-sm">{REFRESH_RANGES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</select></div>
            <Button type="submit" disabled={run.isPending || !symbol.trim()}>{run.isPending ? "Refreshing…" : "Refresh now"}</Button>
          </form>
          {run.isError && <p role="alert" className="mt-3 text-sm text-loss">{run.error instanceof Error ? run.error.message : "The refresh didn't complete."}</p>}
          {result && <p role="status" className="mt-3 text-sm">{result.symbol}: prices {result.prices === "failed" ? <span className="text-loss">failed</span> : <span className="text-gain">{n(result.prices)} days saved</span>} · details {result.details === "ok" ? <span className="text-gain">saved</span> : <span className="text-loss">failed</span>}</p>}
        </section>

        {h && (h.daily.issues.length > 0 || h.profiles.issues.length > 0) && (
          <section className="mt-6 grid gap-6 md:grid-cols-2">
            {h.daily.issues.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-lg font-semibold">Daily prices behind</h2>
                <p className="mt-1 text-xs text-muted-foreground">Oldest first{h.daily.behind + h.daily.missing > h.daily.issues.length ? `, first ${h.daily.issues.length} of ${n(h.daily.behind + h.daily.missing)}` : ""}.</p>
                <ul className="mt-3 max-h-80 divide-y divide-border overflow-y-auto">
                  {h.daily.issues.map((i) => (
                    <li key={i.symbol} className="flex items-center justify-between gap-3 py-2 text-sm"><span className="font-mono">{i.symbol}</span><span className="flex items-center gap-3"><span className="font-mono text-muted-foreground">{i.last ? formatFullDate(i.last) : "none"}</span><Button variant="ghost" size="sm" disabled={run.isPending} onClick={() => { setSymbol(i.symbol); run.mutate({ symbol: i.symbol, range: i.last ? "5d" : "10y" }); }}>Refresh</Button></span></li>
                  ))}
                </ul>
              </div>
            )}
            {h.profiles.issues.length > 0 && (
              <div className="rounded-lg border border-border bg-card p-5">
                <h2 className="font-display text-lg font-semibold">Details missing</h2>
                <ul className="mt-3 flex flex-wrap gap-2">{h.profiles.issues.map((s) => <li key={s} className="rounded-sm border border-border px-2 py-1 font-mono text-xs">{s}</li>)}</ul>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
