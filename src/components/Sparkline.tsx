import { Line, LineChart, ResponsiveContainer, YAxis } from "recharts";
import { priceHistory, type Asset } from "@/lib/market-data";
import type { Candle } from "@/lib/candles";

export function Sparkline({ asset, points }: { asset: Asset; points?: Candle[] | undefined }) {
  const data = points ? points.map((p, day) => ({ day, price: p.close })) : Number.isFinite(asset.price) ? priceHistory(asset, 60) : [];
  const up = (data[data.length - 1]?.price ?? 0) >= (data[0]?.price ?? 0);
  return (
    <div className="h-8 w-24">
      {data.length === 0 ? <span className="text-muted-foreground">—</span> :
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line type="monotone" dataKey="price" dot={false} strokeWidth={1.5} isAnimationActive={false} stroke={up ? "var(--gain)" : "var(--loss)"} />
        </LineChart>
      </ResponsiveContainer>}
    </div>
  );
}
