import { z } from "zod";

export const INVESTING_US_STARTING_CASH = 100_000;

export const investingOrderSchema = z.object({
  symbol: z.string().trim().toUpperCase().regex(/^[A-Z.-]{1,10}$/, "Enter a valid symbol."),
  side: z.enum(["buy", "sell"]),
  orderType: z.enum(["market", "limit", "stop"]),
  quantity: z.number().finite().positive("Quantity must be greater than zero.").max(1_000_000),
  limitPrice: z.number().finite().positive().optional(),
  stopPrice: z.number().finite().positive().optional(),
}).superRefine((order, ctx) => {
  if (order.orderType === "limit" && order.limitPrice === undefined) {
    ctx.addIssue({ code: "custom", path: ["limitPrice"], message: "Enter a limit price." });
  }
  if (order.orderType === "stop" && order.stopPrice === undefined) {
    ctx.addIssue({ code: "custom", path: ["stopPrice"], message: "Enter a stop price." });
  }
  if (order.orderType === "stop" && order.side !== "sell") {
    ctx.addIssue({ code: "custom", path: ["side"], message: "Stop-loss orders must be sell orders." });
  }
});

export type InvestingOrderInput = z.infer<typeof investingOrderSchema>;
export type OrderSide = "buy" | "sell";
export type OrderType = "market" | "limit" | "stop";
export type OrderStatus = "open" | "filled" | "cancelled";

export interface PaperPrice { symbol: string; date: string; close: number }
export interface PaperPosition { symbol: string; quantity: number; totalCost: number }
export interface PaperOrder {
  id: string;
  symbol: string;
  side: OrderSide;
  orderType: OrderType;
  quantity: number;
  limitPrice: number | null;
  stopPrice: number | null;
  reservedCash: number;
  status: OrderStatus;
  filledPrice: number | null;
  realizedPnl: number | null;
  createdAt: string;
  filledAt: string | null;
  cancelledAt: string | null;
}
export interface InvestingAccount {
  cashBalance: number;
  initialCash: number;
  positions: PaperPosition[];
  orders: PaperOrder[];
  prices: Record<string, PaperPrice>;
}

export function positionMetrics(position: PaperPosition, price?: PaperPrice) {
  const averageCost = position.totalCost / position.quantity;
  const marketValue = price ? position.quantity * price.close : null;
  const unrealizedPnl = marketValue === null ? null : marketValue - position.totalCost;
  const unrealizedPct = unrealizedPnl === null || position.totalCost === 0 ? null : (unrealizedPnl / position.totalCost) * 100;
  return { averageCost, marketValue, unrealizedPnl, unrealizedPct };
}

export function accountSummary(account: InvestingAccount) {
  const reservedCash = account.orders.filter((order) => order.status === "open").reduce((sum, order) => sum + order.reservedCash, 0);
  const complete = account.positions.every((position) => (account.prices[position.symbol]?.close ?? 0) > 0);
  const marketValue = account.positions.reduce((sum, position) => sum + (positionMetrics(position, account.prices[position.symbol]).marketValue ?? 0), 0);
  const accountValue = complete ? account.cashBalance + reservedCash + marketValue : null;
  const totalPnl = accountValue === null ? null : accountValue - account.initialCash;
  const totalReturnPct = totalPnl === null ? null : (totalPnl / account.initialCash) * 100;
  return { reservedCash, marketValue, complete, accountValue, totalPnl, totalReturnPct };
}
