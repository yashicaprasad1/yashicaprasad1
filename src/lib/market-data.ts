import { INDEX_COMPANIES } from "./constituents";
import { SP500_COMPANIES } from "./sp500";
import { ETF_FUNDS } from "./etfs";
import { MUTUAL_FUNDS } from "./funds";

export type AssetType = "stock" | "etf" | "fund";

export interface Asset {
  symbol: string;
  name: string;
  type: AssetType;
  sector: string;
  price: number;
  change: number; // percent, today
  marketCap?: string; // stocks
  aum?: string; // ETFs and funds
  expenseRatio?: number; // percent
  peRatio?: number;
  dividendYield: number; // percent
  ytd: number; // percent
  oneYear: number; // percent
  description: string;
}

export const ASSETS: Asset[] = [
  { symbol: "AAPL", name: "Apple Inc.", type: "stock", sector: "Technology", price: 231.42, change: 1.12, marketCap: "3.52T", peRatio: 35.1, dividendYield: 0.44, ytd: 18.6, oneYear: 22.4, description: "Designs and sells smartphones, computers, wearables and services worldwide." },
  { symbol: "MSFT", name: "Microsoft Corp.", type: "stock", sector: "Technology", price: 438.17, change: -0.38, marketCap: "3.26T", peRatio: 36.8, dividendYield: 0.72, ytd: 14.2, oneYear: 19.8, description: "Software, cloud computing and productivity platforms for consumers and enterprises." },
  { symbol: "NVDA", name: "NVIDIA Corp.", type: "stock", sector: "Semiconductors", price: 142.66, change: 2.87, marketCap: "3.49T", peRatio: 55.3, dividendYield: 0.03, ytd: 112.4, oneYear: 168.9, description: "Graphics processors and accelerated computing hardware for AI and gaming." },
  { symbol: "AMZN", name: "Amazon.com Inc.", type: "stock", sector: "Consumer", price: 204.31, change: 0.64, marketCap: "2.15T", peRatio: 43.7, dividendYield: 0, ytd: 31.5, oneYear: 38.2, description: "E-commerce, cloud infrastructure, streaming and logistics." },
  { symbol: "JPM", name: "JPMorgan Chase & Co.", type: "stock", sector: "Financials", price: 247.9, change: -1.04, marketCap: "698B", peRatio: 13.2, dividendYield: 2.02, ytd: 42.1, oneYear: 47.6, description: "Global investment banking, consumer banking and asset management." },
  { symbol: "XOM", name: "Exxon Mobil Corp.", type: "stock", sector: "Energy", price: 118.25, change: -0.52, marketCap: "519B", peRatio: 14.6, dividendYield: 3.35, ytd: 9.4, oneYear: 3.1, description: "Integrated oil and gas exploration, production and refining." },
  { symbol: "JNJ", name: "Johnson & Johnson", type: "stock", sector: "Healthcare", price: 154.8, change: 0.21, marketCap: "372B", peRatio: 22.4, dividendYield: 3.2, ytd: -1.2, oneYear: 2.7, description: "Pharmaceuticals and medical technology." },
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", type: "etf", sector: "US Large Cap", price: 598.12, change: 0.41, aum: "612B", expenseRatio: 0.0945, dividendYield: 1.21, ytd: 26.3, oneYear: 31.2, description: "Tracks the S&P 500 index of large US companies." },
  { symbol: "QQQ", name: "Invesco QQQ Trust", type: "etf", sector: "US Tech Growth", price: 509.74, change: 0.89, aum: "318B", expenseRatio: 0.2, dividendYield: 0.58, ytd: 25.8, oneYear: 32.6, description: "Tracks the Nasdaq-100 index of non-financial companies." },
  { symbol: "VTI", name: "Vanguard Total Stock Market ETF", type: "etf", sector: "US Total Market", price: 302.55, change: 0.37, aum: "455B", expenseRatio: 0.03, dividendYield: 1.28, ytd: 25.1, oneYear: 30.4, description: "Broad exposure to the entire US equity market." },
  { symbol: "VXUS", name: "Vanguard Total Intl Stock ETF", type: "etf", sector: "International", price: 62.18, change: -0.24, aum: "82B", expenseRatio: 0.08, dividendYield: 3.1, ytd: 6.2, oneYear: 11.8, description: "Stocks of companies outside the United States." },
  { symbol: "BND", name: "Vanguard Total Bond Market ETF", type: "etf", sector: "Bonds", price: 72.41, change: 0.06, aum: "119B", expenseRatio: 0.03, dividendYield: 3.62, ytd: 1.8, oneYear: 5.9, description: "Investment-grade US bonds across maturities." },
  { symbol: "GLD", name: "SPDR Gold Shares", type: "etf", sector: "Commodities", price: 245.02, change: 1.38, aum: "76B", expenseRatio: 0.4, dividendYield: 0, ytd: 29.7, oneYear: 33.4, description: "Tracks the price of gold bullion." },
  { symbol: "VFIAX", name: "Vanguard 500 Index Admiral", type: "fund", sector: "US Large Cap", price: 549.83, change: 0.4, aum: "1.3T", expenseRatio: 0.04, dividendYield: 1.24, ytd: 26.2, oneYear: 31.1, description: "Mutual fund tracking the S&P 500 index." },
  { symbol: "FXAIX", name: "Fidelity 500 Index Fund", type: "fund", sector: "US Large Cap", price: 207.36, change: 0.41, aum: "560B", expenseRatio: 0.015, dividendYield: 1.25, ytd: 26.3, oneYear: 31.2, description: "Low-cost mutual fund tracking the S&P 500." },
  { symbol: "AGTHX", name: "American Funds Growth Fund of America", type: "fund", sector: "US Growth", price: 78.92, change: 0.72, aum: "300B", expenseRatio: 0.61, dividendYield: 0.36, ytd: 28.4, oneYear: 34.1, description: "Actively managed fund of growth-oriented companies." },
  { symbol: "VTSAX", name: "Vanguard Total Stock Market Admiral", type: "fund", sector: "US Total Market", price: 148.07, change: 0.36, aum: "1.7T", expenseRatio: 0.04, dividendYield: 1.27, ytd: 25.0, oneYear: 30.3, description: "Mutual fund owning the whole US stock market." },
  { symbol: "PIMIX", name: "PIMCO Income Fund", type: "fund", sector: "Multisector Bond", price: 10.68, change: 0.09, aum: "175B", expenseRatio: 0.51, dividendYield: 6.1, ytd: 5.6, oneYear: 9.2, description: "Actively managed income fund across global bond sectors." },
];

const ADDITIONAL_ETFS = [
  {symbol:"VOO",name:"Vanguard S&P 500 ETF",sector:"US Large Cap"},
  {symbol:"IVV",name:"iShares Core S&P 500 ETF",sector:"US Large Cap"},
  {symbol:"VEA",name:"Vanguard FTSE Developed Markets ETF",sector:"International"},
  {symbol:"IEFA",name:"iShares Core MSCI EAFE ETF",sector:"International"},
  {symbol:"AGG",name:"iShares Core US Aggregate Bond ETF",sector:"Bonds"},
];
for (const etf of [...ADDITIONAL_ETFS, ...ETF_FUNDS.map((e) => ({ ...e, sector: "—" }))]) if (!ASSETS.some((a) => a.symbol === etf.symbol)) ASSETS.push({...etf,type:"etf",price:NaN,change:NaN,dividendYield:NaN,ytd:NaN,oneYear:NaN,description:`${etf.name} (${etf.symbol}) stored price history.`});

for (const fund of MUTUAL_FUNDS) {
  const existing = ASSETS.find((a) => a.symbol === fund.symbol);
  if (existing) Object.assign(existing, { price: NaN, change: NaN, dividendYield: NaN, ytd: NaN, oneYear: NaN });
  else ASSETS.push({ ...fund, type: "fund", sector: "—", price: NaN, change: NaN, dividendYield: NaN, ytd: NaN, oneYear: NaN, description: `${fund.name} (${fund.symbol}) stored NAV history.` });
}
// Sample funds outside the real universe are dropped so the Funds tab shows stored data only.
for (let i = ASSETS.length - 1; i >= 0; i--) { const a = ASSETS[i]; if (a?.type === "fund" && !MUTUAL_FUNDS.some((f) => f.symbol === a.symbol)) ASSETS.splice(i, 1); }

for (const company of [...INDEX_COMPANIES, ...SP500_COMPANIES]) {
  if (!ASSETS.some((a) => a.symbol === company.symbol)) {
    ASSETS.push({ ...company, type: "stock", sector: "—", price: NaN, change: NaN, dividendYield: NaN, ytd: NaN, oneYear: NaN, description: `${company.name} (${company.symbol}) daily closing price history.` });
  }
}

export const INDICES = [
  { name: "S&P 500", value: 5998.74, change: 0.42 },
  { name: "Nasdaq 100", value: 19218.17, change: 0.83 },
  { name: "Dow 30", value: 44722.06, change: -0.12 },
  { name: "Russell 2000", value: 2425.66, change: 0.61 },
  { name: "10Y Treasury", value: 4.18, change: -1.2 },
];

export const TYPE_LABEL: Record<AssetType, string> = { stock: "Stock", etf: "ETF", fund: "Fund" };

export function getAsset(symbol: string): Asset | undefined {
  return ASSETS.find((a) => a.symbol === symbol.toUpperCase());
}

/** Deterministic daily price history ending at the current price. */
export function priceHistory(asset: Asset, days: number): { day: number; price: number }[] {
  let seed = [...asset.symbol].reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const drift = Math.log(1 + asset.oneYear / 100) / 252;
  const vol = asset.type === "stock" ? 0.018 : asset.sector.includes("Bond") || asset.sector === "Bonds" ? 0.003 : 0.009;
  const steps: number[] = [];
  for (let i = 0; i < days; i++) steps.push(drift + (rand() - 0.5) * 2 * vol);
  // Random walk in log space, then tilted so the start matches the expected return over the range.
  const logs: number[] = [0];
  for (const st of steps) logs.push((logs[logs.length - 1] ?? 0) + st);
  const end = logs[days] ?? 0;
  const target = drift * days;
  return logs.map((l, i) => {
    const shifted = l - end - ((target - end) * (days - i)) / days;
    return { day: i - days, price: Math.round(asset.price * Math.exp(shifted) * 100) / 100 };
  });
}

export const fmtPct = (n: number) => Number.isFinite(n) ? `${n > 0 ? "+" : ""}${n.toFixed(2)}%` : "—";
export const fmtPrice = (n: number) => Number.isFinite(n) ? n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—";
