import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { PAGE_SIZE, withSnapshot } from "@/lib/market-list";
import { marketSnapshotsQueryOptions } from "@/lib/market-snapshots";
import { ListPagination } from "@/components/ListPagination";
import { ArrowLeft, Download, GitCompare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useWatchlist } from "@/hooks/use-watchlist";
import { getAsset, TYPE_LABEL, fmtPrice } from "@/lib/market-data";
import { exportFilename, watchlistCsv } from "@/lib/export-csv";
import { deliverFile } from "@/lib/download";
import { Change } from "@/components/Change";
import { Sparkline } from "@/components/Sparkline";
import { WatchButton } from "@/components/WatchButton";
import { UserThemeControl } from "@/components/UserThemeControl";
import { GlobalSearch } from "@/components/GlobalSearch";

export const Route = createFileRoute("/_authenticated/watchlist")({
  head: () => ({
    meta: [
      { title: "My watchlist | YashInvesting" },
      { name: "description", content: "Your saved stocks, ETFs and funds." },
      { property: "og:title", content: "My watchlist | YashInvesting" },
      { property: "og:description", content: "Your saved stocks, ETFs and funds." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WatchlistPage,
});

function WatchlistPage() {
  const { symbols, isLoading } = useWatchlist();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const assets = symbols.map(getAsset).filter((a) => a !== undefined);
  const [exportError, setExportError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [requestedPage, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(assets.length / PAGE_SIZE));
  const page = Math.min(requestedPage, pages);
  const start = (page - 1) * PAGE_SIZE;
  const visible = assets.slice(start, start + PAGE_SIZE);
  const snapshots = useQuery(marketSnapshotsQueryOptions(visible.map((a) => a.symbol)));
  const rows = visible.map((a) => withSnapshot(a, snapshots.data?.[a.symbol]));

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  async function exportCsv() {
    setExportError("");
    setExporting(true);
    try {
      const current = [];
      for (let i = 0; i < assets.length; i += PAGE_SIZE) {
        const batch = assets.slice(i, i + PAGE_SIZE);
        const data = await qc.fetchQuery(marketSnapshotsQueryOptions(batch.map((a) => a.symbol)));
        current.push(...batch.map((a) => withSnapshot(a, data[a.symbol])));
      }
      const blob = new Blob([watchlistCsv(current)], { type: "text/csv;charset=utf-8" });
      await deliverFile(blob, exportFilename());
    } catch {
      setExportError("Couldn't refresh the export figures. Please try again.");
    } finally { setExporting(false); }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-4xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Markets</Link>
          <div className="flex flex-wrap items-center gap-4">
            <GlobalSearch />
            <UserThemeControl />
            {assets.length >= 2 ? (
              <Link to="/compare" search={{ symbols: symbols.filter((s) => getAsset(s)?.type === "stock").slice(0, 6).join(",") }} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:border-primary"><GitCompare className="h-4 w-4" /> Compare</Link>
            ) : (
              <span aria-disabled="true" className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm opacity-50"><GitCompare className="h-4 w-4" /> Compare</span>
            )}
            <button
              type="button"
              onClick={exportCsv}
              disabled={assets.length === 0 || exporting}
              className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-4 w-4" /> {exporting ? "Exporting…" : "Export CSV"}
            </button>
            <button type="button" onClick={signOut} className="text-sm text-muted-foreground hover:text-foreground">Sign out</button>
          </div>
        </div>
        {exportError && <p role="alert" className="mt-4 text-destructive">{exportError}</p>}
        <h1 className="mt-6 font-display text-4xl font-semibold tracking-tight">My watchlist</h1>
        <p className="mt-2 text-muted-foreground">Symbols you've starred. Click one to open its details.</p>

        <div className="mt-8 divide-y divide-border rounded-lg border border-border bg-card">
          {isLoading && <p className="p-6 text-muted-foreground">Loading…</p>}
          {!isLoading && assets.length === 0 && (
            <div className="p-10 text-center">
              <p className="text-muted-foreground">Nothing saved yet. Tap the star next to any symbol to add it here.</p>
              <Link to="/" className="mt-4 inline-block text-primary underline">Browse markets</Link>
            </div>
          )}
          {rows.map((a) => (
            <div key={a.symbol} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
              <Link to="/asset/$symbol" params={{ symbol: a.symbol }} className="min-w-0 hover:text-primary">
                <div className="font-mono font-semibold">{a.symbol} <span className="ml-1 text-xs font-normal text-muted-foreground">{TYPE_LABEL[a.type]}</span></div>
                <div className="truncate text-sm text-muted-foreground">{a.name}</div>
              </Link>
              <div className="hidden sm:block"><Sparkline asset={a} points={snapshots.data?.[a.symbol]?.points} /></div>
              <div className="text-right">
                <div className="font-mono tabular-nums">${fmtPrice(a.price)}</div>
                <Change value={a.change} className="text-xs" />
              </div>
              <div className="hidden sm:block"><WatchButton symbol={a.symbol} compact /></div>
            </div>
          ))}
        </div>
        {assets.length > 0 && <ListPagination page={page} pages={pages} total={assets.length} start={start} count={rows.length} onPage={setPage} />}
      </main>
    </div>
  );
}
