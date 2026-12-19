import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { investingOrderSchema, type InvestingAccount, type OrderSide, type OrderStatus, type OrderType, type PaperPrice } from "./investing-us";

const symbolSchema = z.string().trim().toUpperCase().regex(/^[A-Z.-]{1,10}$/);
const number = (value: number | string) => Number(value);

function tradingError(message: string): Error {
  const known = ["Insufficient buying power", "Insufficient available shares", "No stored closing price", "Open order not found", "Enter a valid", "Quantity must", "Stop-loss orders", "Invalid order"];
  const clean = known.find((prefix) => message.includes(prefix));
  return new Error(clean ? message.slice(message.indexOf(clean)) : "The trading request couldn't be completed. Please try again.");
}

async function readAccount(context: { supabase: any }): Promise<InvestingAccount> {
  const { error: executionError } = await context.supabase.rpc("execute_due_paper_orders");
  if (executionError) throw tradingError(executionError.message);
  const [portfolioResult, positionsResult, ordersResult] = await Promise.all([
    context.supabase.from("paper_portfolios").select("cash_balance,initial_cash").single(),
    context.supabase.from("paper_positions").select("symbol,quantity,total_cost").order("symbol"),
    context.supabase.from("paper_orders").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  if (portfolioResult.error || positionsResult.error || ordersResult.error) throw new Error("Your investingUS account couldn't be loaded. Please try again.");
  const positions = positionsResult.data.map((row: any) => ({ symbol: row.symbol, quantity: number(row.quantity), totalCost: number(row.total_cost) }));
  const symbols = positions.map((position: { symbol: string }) => position.symbol);
  let prices: PaperPrice[] = [];
  if (symbols.length) {
    const { data, error } = await context.supabase.rpc("get_paper_prices", { p_symbols: symbols });
    if (error) throw new Error("Current position values couldn't be loaded. Please try again.");
    prices = data.map((row: any) => ({ symbol: row.symbol, date: row.date, close: number(row.close) }));
  }
  return {
    cashBalance: number(portfolioResult.data.cash_balance),
    initialCash: number(portfolioResult.data.initial_cash),
    positions,
    orders: ordersResult.data.map((row: any) => ({
      id: row.id, symbol: row.symbol, side: row.side as OrderSide, orderType: row.order_type as OrderType,
      quantity: number(row.quantity), limitPrice: row.limit_price === null ? null : number(row.limit_price),
      stopPrice: row.stop_price === null ? null : number(row.stop_price), reservedCash: number(row.reserved_cash),
      status: row.status as OrderStatus, filledPrice: row.filled_price === null ? null : number(row.filled_price),
      realizedPnl: row.realized_pnl === null ? null : number(row.realized_pnl), createdAt: row.created_at,
      filledAt: row.filled_at, cancelledAt: row.cancelled_at,
    })),
    prices: Object.fromEntries(prices.map((price) => [price.symbol, price])),
  };
}

export const getInvestingUsAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => readAccount(context));

export const getInvestingUsQuote = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ symbol: symbolSchema }).parse(input))
  .handler(async ({ data, context }): Promise<PaperPrice | null> => {
    const { data: rows, error } = await context.supabase.rpc("get_paper_prices", { p_symbols: [data.symbol] });
    if (error) throw new Error("The latest stored close couldn't be loaded.");
    const row = rows[0];
    return row ? { symbol: row.symbol, date: row.date, close: number(row.close) } : null;
  });

export const placeInvestingOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => investingOrderSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("place_paper_order", {
      p_symbol: data.symbol, p_side: data.side, p_order_type: data.orderType, p_quantity: data.quantity,
      ...(data.orderType === "limit" ? { p_limit_price: data.limitPrice! } : {}),
      ...(data.orderType === "stop" ? { p_stop_price: data.stopPrice! } : {}),
    });
    if (error) throw tradingError(error.message);
    return { id };
  });

export const cancelInvestingOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("cancel_paper_order", { p_order_id: data.id });
    if (error) throw tradingError(error.message);
    return { cancelled: true };
  });

export const resetInvestingUsAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase.rpc("reset_paper_portfolio");
    if (error) throw tradingError(error.message);
    return { reset: true };
  });
