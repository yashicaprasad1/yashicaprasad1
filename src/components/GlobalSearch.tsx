import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchAssets } from "@/lib/asset-search";
import { TYPE_LABEL } from "@/lib/market-data";

export function GlobalSearch() {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const results = useMemo(() => searchAssets(query), [query]);
  const active = results[activeIndex];

  useEffect(() => setActiveIndex(0), [query]);

  useEffect(() => {
    const focusSearch = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", focusSearch);
    return () => document.removeEventListener("keydown", focusSearch);
  }, []);

  const choose = (symbol: string) => {
    setQuery("");
    setOpen(false);
    void navigate({ to: "/asset/$symbol", params: { symbol } });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
      return;
    }
    if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Enter" && active && query.trim()) {
      event.preventDefault();
      choose(active.symbol);
    }
  };

  return (
    <div
      className="relative w-full min-w-0 sm:w-64 lg:w-72"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        ref={inputRef}
        value={query}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="h-10 bg-background pl-9 pr-9"
        placeholder="Search symbol or name"
        aria-label="Search symbol or name"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && Boolean(query.trim())}
        aria-controls={`${id}-results`}
        aria-activedescendant={open && active ? `${id}-option-${active.symbol}` : undefined}
        autoComplete="off"
      />
      {query && (
        <button
          type="button"
          aria-label="Clear asset search"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-1 text-muted-foreground hover:text-foreground"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => { setQuery(""); inputRef.current?.focus(); }}
        >
          <X className="h-4 w-4" aria-hidden />
        </button>
      )}
      {open && query.trim() && (
        <div id={`${id}-results`} role="listbox" aria-label="Matching assets" className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md">
          {results.length === 0 ? (
            <p role="status" className="px-3 py-4 text-sm text-muted-foreground">No matching assets.</p>
          ) : results.map((asset, index) => (
            <Link
              key={asset.symbol}
              id={`${id}-option-${asset.symbol}`}
              to="/asset/$symbol"
              params={{ symbol: asset.symbol }}
              role="option"
              aria-selected={index === activeIndex}
              className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-sm px-3 py-2 ${index === activeIndex ? "bg-accent text-accent-foreground" : ""}`}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => { setQuery(""); setOpen(false); }}
            >
              <span className="min-w-0">
                <span className="block font-mono text-sm font-semibold">{asset.symbol}</span>
                <span className="block truncate text-xs text-muted-foreground">{asset.name}</span>
              </span>
              <span className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">{TYPE_LABEL[asset.type]}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
