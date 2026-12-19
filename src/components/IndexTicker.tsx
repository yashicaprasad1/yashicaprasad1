import { useEffect, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Pause, Play } from "lucide-react";
import { indicesQueryOptions } from "@/lib/indices";
import type { IndexQuote } from "@/lib/indices.functions";
import { fmtPrice } from "@/lib/market-data";
import { formatStamp } from "@/lib/market-hours";
import { Change } from "@/components/Change";

function Items({ list, hidden }: { list: IndexQuote[]; hidden?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-10 pr-10" aria-hidden={hidden || undefined}>
      {list.map((i) => (
        <div key={i.name} className="shrink-0">
          <div className="text-xs text-muted-foreground">{i.name}{!i.live && " · Sample"}</div>
          <div className="font-mono text-sm tabular-nums">{i.unit === "$" && "$"}{fmtPrice(i.value)}{i.unit === "%" && "%"} <Change value={i.change} className="text-xs" /></div>
        </div>
      ))}
    </div>
  );
}

export function IndexTicker() {
  const { data: list } = useSuspenseQuery(indicesQueryOptions);
  const latest = Math.max(0, ...list.filter((i) => i.live).map((i) => i.time));
  const [playing, setPlaying] = useState(false);
  // Decided after mount: the server cannot read the visitor's motion setting.
  useEffect(() => { setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches); }, []);
  return (
    <div className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-3">
        <div aria-label="Market futures" data-testid="ticker-track" data-playing={playing} className={`group min-w-0 flex-1 ${playing ? "overflow-hidden" : "overflow-x-auto"}`}>
          <div className={`flex w-max ${playing ? "ticker-scroll group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused]" : ""}`}>
            <Items list={list} />
            {playing && <Items list={list} hidden />}
          </div>
        </div>
        <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause ticker" : "Play ticker"} className="shrink-0 rounded-md border border-border p-1.5 text-muted-foreground hover:border-primary hover:text-foreground">
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
        {latest > 0 && <div className="shrink-0 font-mono text-xs text-muted-foreground" data-testid="index-status">{formatStamp(latest)}</div>}
      </div>
    </div>
  );
}
