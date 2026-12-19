import { describe, expect, it } from "vitest";
import { defaultComparison, marketCapLeaders, watchlistComparison } from "@/lib/stock-comparison";
import { readLocalComparison } from "@/hooks/use-saved-comparison";

const leaders = ["AAPL", "GOOGL", "NVDA", "MSFT"];
describe("comparison defaults", () => {
  it("uses three market-cap leaders for an empty watchlist", () => {
    expect(defaultComparison([], leaders)).toEqual(["AAPL", "GOOGL", "NVDA"]);
  });
  it("pairs one saved stock with two biggest other companies", () => {
    expect(defaultComparison(["JPM"], leaders)).toEqual(["JPM", "AAPL", "GOOGL"]);
  });
  it("does not repeat a watchlist stock already among the leaders", () => {
    expect(defaultComparison(["AAPL"], leaders)).toEqual(["AAPL", "GOOGL", "NVDA"]);
  });
  it("uses a populated watchlist up to six stocks", () => {
    expect(defaultComparison(["JPM", "JNJ", "AMD", "NVDA", "AAPL", "MSFT", "AMZN"], leaders))
      .toEqual(["JPM", "JNJ", "AMD", "NVDA", "AAPL", "MSFT"]);
  });
  it("restores a saved comparison before watchlist defaults", () => {
    expect(defaultComparison(["AAPL"], leaders, ["NVDA", "AMD"]))
      .toEqual(["NVDA", "AMD"]);
  });
  it("compares every watchlist stock up to six", () => {
    expect(watchlistComparison(["JPM", "JNJ", "AMD", "NVDA", "AAPL", "MSFT", "AMZN"], leaders))
      .toEqual(["JPM", "JNJ", "AMD", "NVDA", "AAPL", "MSFT"]);
  });
  it("pairs one watchlist stock with the two biggest other companies", () => {
    expect(watchlistComparison(["JPM"], leaders)).toEqual(["JPM", "AAPL", "GOOGL"]);
  });
  it("offers nothing for an empty watchlist", () => {
    expect(watchlistComparison([], leaders)).toEqual([]);
  });
  it("skips saved symbols that cannot be compared", () => {
    expect(watchlistComparison(["SPY", "INVALID", "NVDA", "AAPL"], leaders))
      .toEqual(["NVDA", "AAPL"]);
  });
  it("ranks actual market caps and counts Alphabet once", () => {
    expect(marketCapLeaders([
      { symbol: "NVDA", market_cap: 30 }, { symbol: "AAPL", market_cap: 50 },
      { symbol: "GOOGL", market_cap: 40 }, { symbol: "GOOG", market_cap: 39 },
      { symbol: "MSFT", market_cap: null },
    ])).toEqual(["AAPL", "GOOGL", "NVDA"]);
  });
  it("restores guest symbols and performance period", () => {
    localStorage.setItem("yashfin-comparison:guest", JSON.stringify({ symbols: ["NVDA", "AMD"], range: "5Y" }));
    expect(readLocalComparison(null)).toEqual({ symbols: ["NVDA", "AMD"], range: "5Y" });
    localStorage.clear();
  });
  it("never restores a guest or another account's comparison for a signed-in investor", () => {
    localStorage.setItem("yashfin-comparison:guest", JSON.stringify({ symbols: ["NVDA", "AMD"], range: "5Y" }));
    localStorage.setItem("yashfin-comparison:other-user", JSON.stringify({ symbols: ["AAPL", "MSFT"], range: "1Y" }));
    expect(readLocalComparison("new-user")).toBeNull();
    localStorage.clear();
  });
});