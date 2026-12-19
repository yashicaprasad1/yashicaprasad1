import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowLeftRight, RotateCcw, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { UserThemeControl } from "@/components/UserThemeControl";
import { GlobalSearch } from "@/components/GlobalSearch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Change } from "@/components/Change";
import { getAsset, fmtPrice } from "@/lib/market-data";
import { formatFullDate } from "@/lib/date-format";
import { accountSummary, investingOrderSchema, positionMetrics, type InvestingOrderInput, type OrderSide, type OrderType } from "@/lib/investing-us";
import { cancelInvestingOrder, getInvestingUsAccount, getInvestingUsQuote, placeInvestingOrder, resetInvestingUsAccount } from "@/lib/investing-us.functions";

const money = (value: number | null) => value === null || !Number.isFinite(value) ? "—" : `$${fmtPrice(value)}`;
const quantity = (value: number) => value.toLocaleString("en-US", { maximumFractionDigits: 6 });

export const Route = createFileRoute("/_authenticated/investingUS")({
  validateSearch: (search: Record<string, unknown>): { symbol?: string; side?: OrderSide } => ({
    ...(typeof search["symbol"] === "string" && /^[A-Z.-]{1,10}$/i.test(search["symbol"]) ? { symbol: search["symbol"].toUpperCase() } : {}),
    ...(search["side"] === "buy" || search["side"] === "sell" ? { side: search["side"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Paper Trading | YashInvesting" },
      { name: "description", content: "Practice investing with $100,000 virtual cash, market orders, limit orders and stop-loss orders." },
      { property: "og:title", content: "Paper Trading | YashInvesting" },
      { property: "og:description", content: "A private simulated investing account using stored market closing prices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ({ reset }) => {
    const router = useRouter();
    return <main className="mx-auto max-w-3xl p-8 text-foreground"><p role="alert">Your investingUS account couldn't load.</p><Button className="mt-4" onClick={() => { void router.invalidate(); reset(); }}>Try again</Button></main>;
  },
  component: InvestingUsPage,
});

function InvestingUsPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const getAccount = useServerFn(getInvestingUsAccount);
  const getQuote = useServerFn(getInvestingUsQuote);
  const placeOrder = useServerFn(placeInvestingOrder);
  const cancelOrder = useServerFn(cancelInvestingOrder);
  const resetAccount = useServerFn(resetInvestingUsAccount);
  const { data: account } = useSuspenseQuery({ queryKey: ["investing-us-account"], queryFn: () => getAccount(), refetchInterval: 60_000 });
  const [side, setSide] = useState<OrderSide>(search.side ?? "buy");
  const [orderType, setOrderType] = useState<OrderType>("market");
  const [shares, setShares] = useState("1");
  const [limitPrice, setLimitPrice] = useState("");
  const [stopPrice, setStopPrice] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [resetOpen, setResetOpen] = useState(false);
  const symbol = search.symbol ?? "AAPL";
  const quote = useQuery({ queryKey: ["investing-us-quote", symbol], queryFn: () => getQuote({ data: { symbol } }), staleTime: 60_000 });
  const summary = accountSummary(account);
  const openOrders = account.orders.filter((order) => order.status === "open");
  const history = account.orders.filter((order) => order.status !== "open");

  const refresh = () => qc.invalidateQueries({ queryKey: ["investing-us-account"] });
  const place = useMutation({
    mutationFn: (input: InvestingOrderInput) => placeOrder({ data: input }),
    onSuccess: async () => { await refresh(); setMessage("Order submitted. Your account has been updated."); setError(""); },
    onError: (cause) => { setError(cause.message); setMessage(""); },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => cancelOrder({ data: { id } }),
    onSuccess: async () => { await refresh(); setMessage("Order cancelled and any reserved cash released."); },
    onError: (cause) => setError(cause.message),
  });
  const reset = useMutation({
    mutationFn: () => resetAccount(),
    onSuccess: async () => { await refresh(); setResetOpen(false); setMessage("Account reset to $100,000 virtual cash."); setError(""); },
    onError: (cause) => setError(cause.message),
  });

  async function signOut() {
    await qc.cancelQueries(); qc.clear(); await supabase.auth.signOut(); navigate({ to: "/auth", replace: true });
  }
  function changeOrderType(value: OrderType) {
    setOrderType(value);
    if (value === "stop") setSide("sell");
    if (value === "limit" && !limitPrice && quote.data) setLimitPrice(quote.data.close.toFixed(2));
    if (value === "stop" && !stopPrice && quote.data) setStopPrice(quote.data.close.toFixed(2));
  }
  function submit(event: FormEvent) {
    event.preventDefault(); setMessage(""); setError("");
    const parsed = investingOrderSchema.safeParse({
      symbol, side, orderType, quantity: Number(shares),
      ...(orderType === "limit" ? { limitPrice: Number(limitPrice) } : {}),
      ...(orderType === "stop" ? { stopPrice: Number(stopPrice) } : {}),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the order details."); return; }
    place.mutate(parsed.data);
  }
  const estimatedPrice = orderType === "limit" ? Number(limitPrice) : quote.data?.close ?? NaN;
  const estimatedValue = Number(shares) * estimatedPrice;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Markets</Link>
          <div className="flex flex-wrap items-center gap-4"><GlobalSearch /><Link to="/watchlist" className="text-sm text-muted-foreground hover:text-foreground">Watchlist</Link><UserThemeControl /><button type="button" onClick={signOut} className="text-sm text-muted-foreground hover:text-foreground">Sign out</button></div>
        </div>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div><div className="flex items-center gap-2 font-mono text-sm text-primary"><ArrowLeftRight className="h-4 w-4" /> PAPER TRADING</div><h1 className="mt-1 font-display text-4xl font-semibold tracking-tight">investingUS</h1><p className="mt-2 text-muted-foreground">Practice with virtual cash. Orders use the latest stored closing price.</p></div>
          <Button variant="outline" onClick={() => setResetOpen(true)}><RotateCcw /> Reset account</Button>
        </div>

        <section aria-label="Account summary" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[{ label: "Account value", value: money(summary.accountValue) }, { label: "Total P&L", value: money(summary.totalPnl), pnl: summary.totalPnl }, { label: "Buying power", value: money(account.cashBalance) }, { label: "Reserved for orders", value: money(summary.reservedCash) }].map((item) => (
            <div key={item.label} className="rounded-lg border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{item.label}</p><p className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${item.pnl !== undefined ? item.pnl !== null && item.pnl >= 0 ? "text-gain" : "text-loss" : ""}`}>{item.value}</p>{item.label === "Total P&L" && <Change value={summary.totalReturnPct ?? NaN} className="mt-1 block text-xs" />}</div>
          ))}
        </section>
        {(message || error) && <p role={error ? "alert" : "status"} className={`mt-4 rounded-lg border px-4 py-3 text-sm ${error ? "border-destructive text-destructive" : "border-border bg-card text-foreground"}`}>{error || message}</p>}

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
          <section className="overflow-hidden rounded-lg border border-border bg-card">
            <div className="border-b border-border p-5"><h2 className="font-display text-xl font-semibold">Holdings</h2><p className="mt-1 text-sm text-muted-foreground">Open positions valued at stored closes.</p></div>
            <div className="overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead className="text-left text-xs uppercase tracking-wide text-muted-foreground"><tr className="border-b border-border"><th className="px-5 py-3 font-medium">Symbol</th><th className="px-3 py-3 text-right font-medium">Shares</th><th className="px-3 py-3 text-right font-medium">Avg cost</th><th className="px-3 py-3 text-right font-medium">Value</th><th className="px-5 py-3 text-right font-medium">Unrealized P&L</th></tr></thead><tbody className="divide-y divide-border">
              {account.positions.map((position) => { const metrics = positionMetrics(position, account.prices[position.symbol]); const price = account.prices[position.symbol]; return <tr key={position.symbol}><td className="px-5 py-4"><Link to="/asset/$symbol" params={{ symbol: position.symbol }} className="font-mono font-semibold hover:text-primary">{position.symbol}</Link><div className="text-xs text-muted-foreground">{getAsset(position.symbol)?.name ?? "Stored asset"}{price ? ` · ${formatFullDate(price.date)}` : ""}</div></td><td className="px-3 py-4 text-right font-mono">{quantity(position.quantity)}</td><td className="px-3 py-4 text-right font-mono">{money(metrics.averageCost)}</td><td className="px-3 py-4 text-right font-mono">{money(metrics.marketValue)}</td><td className="px-5 py-4 text-right"><span className={`font-mono ${metrics.unrealizedPnl === null ? "text-muted-foreground" : metrics.unrealizedPnl >= 0 ? "text-gain" : "text-loss"}`}>{money(metrics.unrealizedPnl)}</span><Change value={metrics.unrealizedPct ?? NaN} className="block text-xs" /></td></tr>; })}
              {account.positions.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">No holdings yet. Place your first market order.</td></tr>}
            </tbody></table></div>
          </section>

          <section className="rounded-lg border border-border bg-card p-5">
            <h2 className="font-display text-xl font-semibold">Order ticket</h2><p className="mt-1 text-sm text-muted-foreground">Virtual funds only · fractional quantities allowed</p>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <div><label htmlFor="trade-symbol" className="text-sm font-medium">Symbol</label><Input id="trade-symbol" className="mt-1.5 font-mono uppercase" value={symbol} onChange={(event) => navigate({ to: "/investingUS", search: { symbol: event.target.value.toUpperCase() }, replace: true })} maxLength={10} required /></div>
              <div className="rounded-md bg-muted p-3 text-sm">{quote.isFetching ? <span className="text-muted-foreground">Loading stored close…</span> : quote.data ? <div className="flex justify-between gap-3"><span className="font-mono font-semibold">{money(quote.data.close)}</span><span className="text-right text-xs text-muted-foreground">Close on {formatFullDate(quote.data.date)}</span></div> : <span className="text-muted-foreground">No stored close for this symbol.</span>}</div>
              <div><span className="text-sm font-medium">Side</span><div className="mt-1.5 grid grid-cols-2 gap-2"><Button type="button" variant={side === "buy" ? "default" : "outline"} aria-pressed={side === "buy"} onClick={() => setSide("buy")}>Buy</Button><Button type="button" variant={side === "sell" ? "default" : "outline"} aria-pressed={side === "sell"} onClick={() => setSide("sell")}>Sell</Button></div></div>
              <div><label htmlFor="order-type" className="text-sm font-medium">Order type</label><select id="order-type" value={orderType} onChange={(event) => changeOrderType(event.target.value as OrderType)} className="mt-1.5 flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="market">Market — fill at latest close</option><option value="limit">Limit — set your target price</option><option value="stop">Stop-loss — sell at or below stop</option></select></div>
              <div><label htmlFor="trade-quantity" className="text-sm font-medium">Quantity</label><Input id="trade-quantity" className="mt-1.5 font-mono" type="number" min="0.000001" max="1000000" step="any" value={shares} onChange={(event) => setShares(event.target.value)} required /></div>
              {orderType === "limit" && <div><label htmlFor="limit-price" className="text-sm font-medium">Limit price</label><Input id="limit-price" className="mt-1.5 font-mono" type="number" min="0.01" step="0.01" value={limitPrice} onChange={(event) => setLimitPrice(event.target.value)} required /><p className="mt-1 text-xs text-muted-foreground">Buy fills at or below this price; sell fills at or above it.</p></div>}
              {orderType === "stop" && <div><label htmlFor="stop-price" className="text-sm font-medium">Stop price</label><Input id="stop-price" className="mt-1.5 font-mono" type="number" min="0.01" step="0.01" value={stopPrice} onChange={(event) => setStopPrice(event.target.value)} required /><p className="mt-1 text-xs text-muted-foreground">Triggers when the latest stored close is at or below this price.</p></div>}
              <div className="flex justify-between border-t border-border pt-3 text-sm"><span className="text-muted-foreground">Estimated value</span><span className="font-mono">{money(Number.isFinite(estimatedValue) ? estimatedValue : null)}</span></div>
              <Button className="w-full" type="submit" disabled={place.isPending || quote.isFetching || !quote.data}>{place.isPending ? "Submitting…" : `${side === "buy" ? "Buy" : "Sell"} ${symbol}`}</Button>
            </form>
          </section>
        </div>

        <section className="mt-6 rounded-lg border border-border bg-card"><div className="border-b border-border p-5"><h2 className="font-display text-xl font-semibold">Open orders</h2><p className="mt-1 text-sm text-muted-foreground">Checked against the latest stored close whenever this account loads.</p></div><div className="divide-y divide-border">
          {openOrders.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><span className="font-mono font-semibold">{order.symbol}</span><span className="ml-2 text-sm capitalize text-muted-foreground">{order.side} {quantity(order.quantity)} · {order.orderType}</span><div className="mt-1 text-xs text-muted-foreground">{order.orderType === "limit" ? `Limit ${money(order.limitPrice)}` : `Stop ${money(order.stopPrice)}`} · Placed {formatFullDate(order.createdAt)}{order.reservedCash > 0 ? ` · ${money(order.reservedCash)} reserved` : ""}</div></div><Button variant="outline" size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate(order.id)}><X /> Cancel</Button></div>)}
          {openOrders.length === 0 && <p className="px-5 py-8 text-center text-muted-foreground">No open limit or stop-loss orders.</p>}
        </div></section>

        <section className="mt-6 overflow-hidden rounded-lg border border-border bg-card"><div className="border-b border-border p-5"><h2 className="font-display text-xl font-semibold">Order history</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="text-left text-xs uppercase tracking-wide text-muted-foreground"><tr className="border-b border-border"><th className="px-5 py-3 font-medium">Date</th><th className="px-3 py-3 font-medium">Order</th><th className="px-3 py-3 font-medium">Type</th><th className="px-3 py-3 text-right font-medium">Fill price</th><th className="px-3 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Realized P&L</th></tr></thead><tbody className="divide-y divide-border">
          {history.map((order) => <tr key={order.id}><td className="px-5 py-4 text-muted-foreground">{formatFullDate(order.filledAt ?? order.cancelledAt ?? order.createdAt)}</td><td className="px-3 py-4"><span className="font-mono font-semibold">{order.symbol}</span> <span className="capitalize text-muted-foreground">{order.side} {quantity(order.quantity)}</span></td><td className="px-3 py-4 capitalize">{order.orderType}</td><td className="px-3 py-4 text-right font-mono">{money(order.filledPrice)}</td><td className="px-3 py-4 capitalize">{order.status}</td><td className={`px-5 py-4 text-right font-mono ${order.realizedPnl === null ? "text-muted-foreground" : order.realizedPnl >= 0 ? "text-gain" : "text-loss"}`}>{money(order.realizedPnl)}</td></tr>)}
          {history.length === 0 && <tr><td colSpan={6} className="px-5 py-8 text-center text-muted-foreground">Filled and cancelled orders will appear here.</td></tr>}
        </tbody></table></div></section>
        <p className="mt-6 text-xs text-muted-foreground">Simulation only. No real trades are placed. Prices are stored daily closes, not live quotes; returns exclude dividends, fees and taxes.</p>
      </main>
      <Dialog open={resetOpen} onOpenChange={setResetOpen}><DialogContent><DialogHeader><DialogTitle>Reset investingUS?</DialogTitle><DialogDescription>This permanently removes all virtual holdings and orders, then restores $100,000 virtual cash. It cannot be undone.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setResetOpen(false)}>Keep account</Button><Button variant="destructive" disabled={reset.isPending} onClick={() => reset.mutate()}>{reset.isPending ? "Resetting…" : "Reset to $100,000"}</Button></DialogFooter></DialogContent></Dialog>
    </div>
  );
}
