import { describe, expect, it } from "vitest";
import { filterVideos, mergeVideos, parseVideoAtom, videoMentionsSymbol, type VideoItem } from "@/lib/videos";

const atom = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/">
  <entry>
    <yt:videoId>dQw4w9WgXcQ</yt:videoId>
    <title><![CDATA[Nvidia earnings &amp; AI guidance]]></title>
    <published>2026-12-11T20:00:00+00:00</published>
    <media:group><media:description><![CDATA[$NVDA quarterly results and cloud demand]]></media:description></media:group>
  </entry>
  <entry><yt:videoId>bad</yt:videoId><title>Invalid</title></entry>
</feed>`;

function video(overrides: Partial<VideoItem> = {}): VideoItem {
  return {
    id: "dQw4w9WgXcQ",
    title: "Nvidia earnings and AI guidance",
    summary: "Quarterly results",
    link: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    published: "2026-12-11T20:00:00.000Z",
    tickers: ["NVDA"],
    source: "CNBC Television",
    thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    ...overrides,
  };
}

describe("video feeds", () => {
  it("parses valid Atom uploads into canonical links and thumbnails", () => {
    const items = parseVideoAtom(atom, "CNBC Television");
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "dQw4w9WgXcQ",
      title: "Nvidia earnings & AI guidance",
      tickers: ["NVDA"],
      source: "CNBC Television",
      published: "2026-12-11T20:00:00.000Z",
      link: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      thumbnail: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
    });
  });

  it("deduplicates videos and sorts newest first", () => {
    const older = video({ published: "2026-12-10T20:00:00.000Z" });
    expect(mergeVideos([[older], [video()]]).map((item) => item.published)).toEqual(["2026-12-11T20:00:00.000Z"]);
  });

  it("matches watchlist stocks by company name as well as ticker", () => {
    expect(videoMentionsSymbol(video({ title: "Apple unveils new chips", tickers: [], summary: "" }), "AAPL")).toBe(true);
    expect(videoMentionsSymbol(video({ title: "Pineapple harvest update", tickers: [], summary: "" }), "AAPL")).toBe(false);
  });

  it("matches explicit ETF symbols in Yours even though news ticker detection uses stocks", () => {
    const item = video({ title: "Inside (XLK) this week", tickers: [], summary: "Technology fund holdings" });
    expect(filterVideos([item], "yours", ["XLK"])).toHaveLength(1);
  });

  it("uses earnings and sector rules for category tabs", () => {
    expect(filterVideos([video()], "earnings", [])).toHaveLength(1);
    expect(filterVideos([video({ title: "Oil rises after OPEC meeting", tickers: [] })], "energy", [])).toHaveLength(1);
    expect(filterVideos([video({ title: "West Bank Palestinians greet new government", tickers: [], summary: "Settler violence and restrictions" })], "finance", [])).toHaveLength(0);
    expect(filterVideos([video({ title: "Kyiv hopes for a holiday truce", tickers: [], summary: "Markets reacted to the talks" })], "finance", [])).toHaveLength(0);
    expect(filterVideos([video({ title: "CBD users stock up before new rules", tickers: [], summary: "Hemp industry update" })], "finance", [])).toHaveLength(0);
    expect(filterVideos([video({ title: "A new cooking show", tickers: [], summary: "Recipes" })], "technology", [])).toHaveLength(0);
  });
  it("matches Macro and Crypto independently of stock mentions", () => {
    const macro = video({ title: "Federal Reserve interest rates decision", tickers: [], summary: "" });
    const crypto = video({ title: "Bitcoin spot ETFs attract inflows", tickers: [], summary: "" });
    expect(filterVideos([macro, crypto, video()], "macro", ["NVDA"])).toEqual([macro]);
    expect(filterVideos([macro, crypto, video()], "crypto", ["NVDA"])).toEqual([crypto]);
  });
  it.each([
    ["consumer-discretionary", "Electric vehicles sales rise"],
    ["consumer-staples", "Consumer staples and groceries outlook"],
    ["communication", "Streaming and telecom outlook"],
    ["materials", "Copper mining stocks climb"],
    ["utilities", "Electricity and power grid investment"],
    ["real-estate", "REITs and housing market outlook"],
  ] as const)("matches the additional %s sector", (tab, title) => {
    const item = video({ title, tickers: [], summary: "" });
    expect(filterVideos([item, video({ title: "A cooking show", tickers: [], summary: "" })], tab, [])).toEqual([item]);
  });
  it("All retains every category without duplicate uploads, newest first", () => {
    const older = video({ id: "abcdefghijk", title: "Bitcoin", published: "2026-12-10T20:00:00.000Z" });
    expect(filterVideos([older, video(), older], "all", [])).toEqual([video(), older]);
  });
  it("comparison matches any selected stock and labels company-name matches", () => {
    const apple = video({ id: "abcdefghijk", title: "Apple unveils new chips", tickers: [], summary: "" });
    const unrelated = video({ id: "lmnopqrstuv", title: "Oil prices rise", tickers: [], summary: "" });
    const items = filterVideos([video(), apple, unrelated], "yours", ["AAPL", "NVDA"]);
    expect(items.map((item) => item.tickers)).toEqual([["NVDA"], ["AAPL"]]);
  });

});
