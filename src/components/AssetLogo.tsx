import { useState } from "react";

/** Company logo for a stock; falls back to the ticker's initials when no logo loads. */
export function AssetLogo({ symbol, name }: { symbol: string; name: string }) {
  const [failed, setFailed] = useState(false);
  const box = "h-10 w-10 shrink-0 overflow-hidden rounded-full border border-border";
  if (failed) return <span aria-hidden="true" data-testid="asset-logo-fallback" className={`${box} inline-flex items-center justify-center bg-primary/15 font-mono text-sm font-semibold text-primary`}>{symbol.replace(/[^A-Z]/g, "").slice(0, 2)}</span>;
  return <img src={`https://assets.parqet.com/logos/symbol/${encodeURIComponent(symbol)}?format=png`} alt={`${name} logo`} width={40} height={40} loading="eager" decoding="async" data-testid="asset-logo" onError={() => setFailed(true)} className={`${box} bg-card object-cover`} />;
}
