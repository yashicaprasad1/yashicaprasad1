import { describe, expect, it } from "vitest";
import { accountSummary, investingOrderSchema, positionMetrics, type InvestingAccount } from "@/lib/investing-us";

describe("investingUS order rules", () => {
  it("accepts a market order without limit or stop prices", () => {
    const result = investingOrderSchema.safeParse({ symbol: "aapl", side: "buy", orderType: "market", quantity: 2 });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.symbol).toBe("AAPL");
  });
  it("requires a positive limit price for limit orders", () => {
    expect(investingOrderSchema.safeParse({ symbol: "AAPL", side: "buy", orderType: "limit", quantity: 2 }).success).toBe(false);
    expect(investingOrderSchema.safeParse({ symbol: "AAPL", side: "buy", orderType: "limit", quantity: 2, limitPrice: 180 }).success).toBe(true);
  });
  it("allows stop-loss orders only for sells", () => {
    expect(investingOrderSchema.safeParse({ symbol: "AAPL", side: "buy", orderType: "stop", quantity: 2, stopPrice: 180 }).success).toBe(false);
    expect(investingOrderSchema.safeParse({ symbol: "AAPL", side: "sell", orderType: "stop", quantity: 2, stopPrice: 180 }).success).toBe(true);
  });
});

describe("investingUS account valuation", () => {
  const account: InvestingAccount = {
    cashBalance: 90_000,
    initialCash: 100_000,
    positions: [{ symbol: "AAPL", quantity: 10, totalCost: 1_800 }],
    orders: [{ id: "1", symbol: "MSFT", side: "buy", orderType: "limit", quantity: 1, limitPrice: 400, stopPrice: null, reservedCash: 400, status: "open", filledPrice: null, realizedPnl: null, createdAt: "2026-12-13", filledAt: null, cancelledAt: null }],
    prices: { AAPL: { symbol: "AAPL", date: "2026-12-12", close: 200 } },
  };
  it("starts with $100,000 initial cash and includes reserved limit-order cash in account value", () => {
    const summary = accountSummary(account);
    expect(account.initialCash).toBe(100_000);
    expect(summary.reservedCash).toBe(400);
    expect(summary.accountValue).toBe(92_400);
    expect(summary.totalPnl).toBe(-7_600);
    expect(summary.totalReturnPct).toBe(-7.6);
  });
  it("calculates average cost and unrealized profit from stored closes", () => {
    expect(positionMetrics(account.positions[0]!, account.prices["AAPL"])).toEqual({ averageCost: 180, marketValue: 2_000, unrealizedPnl: 200, unrealizedPct: 200 / 18 });
  });
  it("does not claim a complete account value when a position has no stored close", () => {
    expect(accountSummary({ ...account, prices: {} }).accountValue).toBeNull();
  });
});
