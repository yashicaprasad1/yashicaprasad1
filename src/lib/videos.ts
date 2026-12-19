import { getAsset } from "./market-data";
import { extractTickers, isEarningsNews, MACRO_PATTERN, CRYPTO_PATTERN, type NewsTab } from "./news";

export interface VideoItem {
  id: string;
  title: string;
  summary: string;
  link: string;
  published: string;
  tickers: string[];
  source: string;
  thumbnail: string;
  publishedEstimated?: boolean;
}

/** Official YouTube channels with public Atom feeds; no API key is required. */
export const VIDEO_CHANNELS = [
  { source: "CNBC Television", channelId: "UCrp_UI8XtuYfpiqluWLD7Lw" },
  { source: "Bloomberg Television", channelId: "UCIALMKvObZNtJ6AmdCLP7Lg" },
  { source: "Yahoo Finance", channelId: "UCEAZeUIeJs0IjQiqTCdVSIg" },
  { source: "Reuters", channelId: "UChqUTb7kYRX8-EiaN3XFrSQ" },
] as const;

const TOPIC_PATTERNS: Record<Exclude<NewsTab, "yours" | "earnings" | "all">, RegExp> = {
  macro: MACRO_PATTERN,
  crypto: CRYPTO_PATTERN,
  technology: /\b(tech(nology)?|software|semiconductors?|chips?|artificial intelligence|AI|cloud computing|cybersecurity|robotics)\b/i,
  finance: /\b(banking|central banks?|bank stocks?|bank earnings|lenders?|financ(e|ial)|federal reserve|fed\b|interest rates?|inflation|treasur(y|ies)|bond market|stock market|markets?|economy|economic|recession|credit|wall street|mad money|invest(or|ing|ment)|stocks|shares|earnings)\b/i,
  healthcare: /\b(health(care)?|biotech|pharma(ceutical)?|medicine|medical|drug|vaccine|hospitals?|weight.loss)\b/i,
  energy: /\b(energy|crude|oil|natural gas|OPEC|refin(er|ing)|drilling|solar|wind power)\b/i,
  "consumer-discretionary": /\b(retail|automakers?|electric vehicles?|restaurants?|luxury|consumer spending|e.commerce|travel|apparel)\b/i,
  "consumer-staples": /\b(consumer staples|groceries|supermarkets?|beverages?|household products?|tobacco|food prices)\b/i,
  communication: /\b(social media|streaming|telecom|entertainment|advertising|broadband)\b/i,
  materials: /\b(materials|metals?|mining|copper|gold prices|chemicals?|fertilizers?|steel)\b/i,
  utilities: /\b(utilities|electricity|power grid|electric utilities|water utilities)\b/i,
  "real-estate": /\b(real estate|REITs?|property|housing|mortgages?|commercial buildings)\b/i,
  industrials: /\b(industrials?|aerospace|defen[cs]e|manufactur(er|ing)|factory|transport(ation)?|airlines?|railroads?|infrastructure|construction|machinery)\b/i,
};

function decode(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function tag(block: string, name: string): string {
  const match = new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`).exec(block);
  return match?.[1] ? decode(match[1]) : "";
}

/** Parse official YouTube Atom entries into safe, canonical video links and thumbnails. */
export function parseVideoAtom(xml: string, source: string): VideoItem[] {
  const videos: VideoItem[] = [];
  for (const match of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const block = match[1] ?? "";
    const id = tag(block, "yt:videoId");
    const title = tag(block, "title");
    const published = new Date(tag(block, "published"));
    if (!/^[\w-]{11}$/.test(id) || !title || Number.isNaN(published.getTime())) continue;
    const summary = tag(block, "media:description");
    videos.push({
      id,
      title,
      summary,
      link: `https://www.youtube.com/watch?v=${id}`,
      published: published.toISOString(),
      tickers: extractTickers(`${title} ${summary}`),
      source,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    });
  }
  return mergeVideos([videos]);
}

type JsonObject = Record<string, unknown>;
function object(value: unknown): JsonObject {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : {};
}
function text(value: unknown): string {
  const obj = object(value);
  if (typeof obj["content"] === "string") return obj["content"];
  if (typeof obj["simpleText"] === "string") return obj["simpleText"];
  return Array.isArray(obj["runs"]) ? obj["runs"].map((run) => object(run)["text"] ?? "").join("") : "";
}

/** Channel pages expose relative upload ages, not exact publication timestamps. */
function uploadDate(label: string, now: number): string {
  const match = /(?:Streamed\s+)?(\d+)\s*(s|m|h|d|w|mo|y|seconds?|minutes?|hours?|days?|weeks?|months?|years?)\s+ago/i.exec(label);
  if (!match) return "";
  const units: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000, mo: 2_592_000_000, y: 31_536_000_000 };
  const unit = match[2]?.toLowerCase() ?? "";
  const key = unit.startsWith("month") ? "mo" : unit.slice(0, unit === "mo" ? 2 : 1);
  return new Date(now - Number(match[1]) * (units[key] ?? 0)).toISOString();
}

/** Read JSON only (never execute page scripts); support current and classic channel cards. */
export function parseVideoChannel(html: string, source: string, now: number): VideoItem[] {
  const marker = /(?:var\s+ytInitialData\s*=|window\["ytInitialData"\]\s*=|ytInitialData\s*=)\s*/.exec(html);
  if (!marker) return [];
  const start = (marker.index ?? 0) + marker[0].length;
  let depth = 0, quoted = false, escaped = false, end = start;
  for (; end < html.length; end++) {
    const char = html[end];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') quoted = false;
    } else if (char === '"') quoted = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) { end++; break; }
  }
  let root: unknown;
  try { root = JSON.parse(html.slice(start, end)); } catch { return []; }
  const items: VideoItem[] = [];
  function visit(value: unknown) {
    if (Array.isArray(value)) { value.forEach(visit); return; }
    const obj = object(value);
    const classic = object(obj["videoRenderer"]);
    const modern = object(obj["lockupViewModel"]);
    const metadata = object(object(modern["metadata"])["lockupMetadataViewModel"]);
    const id = classic["videoId"] ?? modern["contentId"];
    const title = text(classic["title"] ?? metadata["title"]);
    if (typeof id === "string" && /^[\w-]{11}$/.test(id) && title) {
      const dates: string[] = [];
      function findDates(v: unknown) {
        if (Array.isArray(v)) v.forEach(findDates);
        else for (const [key, child] of Object.entries(object(v))) {
          if ((key === "content" || key === "simpleText" || key === "accessibilityLabel") && typeof child === "string" && /ago/i.test(child)) dates.push(child);
          else if (typeof child === "object") findDates(child);
        }
      }
      findDates(classic["publishedTimeText"] ?? metadata["metadata"]);
      const published = dates.map((label) => uploadDate(label, now)).find(Boolean) ?? "";
      const summary = text(classic["descriptionSnippet"]);
      items.push({ id, title, summary, published, publishedEstimated: true, source,
        tickers: extractTickers(`${title} ${summary}`), link: `https://www.youtube.com/watch?v=${id}`,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` });
      return;
    }
    Object.values(obj).forEach(visit);
  }
  // Ignore sidebars and other recommended channels when the main contents are available.
  visit(object(root)["contents"] ?? root);
  return mergeVideos([items]).slice(0, 30);
}

/** Deduplicate uploads and keep the newest videos first. */
export function mergeVideos(lists: VideoItem[][]): VideoItem[] {
  const byId = new Map<string, VideoItem>();
  for (const video of lists.flat()) {
    const existing = byId.get(video.id);
    if (!existing || video.published > existing.published) byId.set(video.id, video);
  }
  return [...byId.values()].sort((a, b) => b.published.localeCompare(a.published));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Match explicit ticker mentions or the asset's recognizable company/fund name. */
export function videoMentionsSymbol(video: VideoItem, symbol: string): boolean {
  const upper = symbol.toUpperCase();
  if (video.tickers.includes(upper)) return true;
  const text = `${video.title} ${video.summary}`;
  if (new RegExp(`(?:\\$|\\(|\\b(?:NASDAQ|NYSE)\\s*:\\s*)${escapeRegExp(upper)}\\b`).test(text)) return true;
  const name = getAsset(upper)?.name
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+(Inc\.?|Corp\.?|Corporation|Company|Co\.?|Ltd\.?|PLC|Holdings.*|Class.*|Admiral.*|Investor.*)$/i, "")
    .replace(/[.&]+$/g, "")
    .trim();
  return !!name && name.length >= 3 && new RegExp(`\\b${escapeRegExp(name)}\\b`, "i").test(text);
}

/** Filter uploads into the same categories used by the article feed. */
export function filterVideos(videos: VideoItem[], tab: NewsTab, symbols: string[]): VideoItem[] {
  if (tab === "all") return mergeVideos([videos]);
  if (tab === "yours") return videos.flatMap((video) => {
    const matches = symbols.filter((symbol) => videoMentionsSymbol(video, symbol));
    return matches.length ? [{ ...video, tickers: [...new Set([...video.tickers, ...matches])] }] : [];
  });
  if (tab === "earnings") return videos.filter(isEarningsNews);
  const pattern = TOPIC_PATTERNS[tab];
  if (tab === "macro" || tab === "crypto") return videos.filter((video) => pattern.test(video.title));
  return videos.filter((video) =>
    symbols.some((symbol) => videoMentionsSymbol(video, symbol)) || pattern.test(video.title),
  );
}
