import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

/** Alternates between messages every few seconds; stoppable, and it does not start for visitors who prefer reduced motion. */
export function RotatingSubtitle({ messages, intervalMs = 4500 }: { messages: string[]; intervalMs?: number }) {
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let swap: ReturnType<typeof setTimeout> | undefined;
    const id = setInterval(() => {
      setShown(false);
      swap = setTimeout(() => { setIndex((i) => (i + 1) % messages.length); setShown(true); }, 300);
    }, intervalMs);
    return () => { clearInterval(id); clearTimeout(swap); setShown(true); };
  }, [playing, intervalMs, messages.length]);

  return (
    <div className="mt-2 flex items-center gap-2 text-muted-foreground">
      <p data-testid="home-subtitle" className={`transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`}>{messages[index]}</p>
      <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause messages" : "Play messages"} title={playing ? "Pause messages" : "Play messages"} className="shrink-0 rounded p-1 hover:text-foreground">
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}
