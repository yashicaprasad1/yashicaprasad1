import { describe, expect, it, vi } from "vitest";
import { parseVideoChannel, VIDEO_CHANNELS, type VideoItem } from "@/lib/videos";
import { loadVideoChannel } from "@/lib/videos.server";

const now = Date.parse("2026-12-12T08:00:00Z");
const channel = VIDEO_CHANNELS[0];
const id = "abcdefghijk";
const modern = { lockupViewModel: { contentId: id, metadata: { lockupMetadataViewModel: {
  title: { content: 'Nvidia ($NVDA) AI chips: "growth" & demand' },
  metadata: { contentMetadataViewModel: { metadataRows: [{ metadataParts: [{ text: { content: "2h ago" } }] }] } },
} } } };
const html = `<script>var ytInitialData = ${JSON.stringify({ contents: [modern, modern] })};</script>`;
const previous = { items: [{ id, title: "Nvidia earnings", summary: "", published: "2026-12-11T12:00:00Z", tickers: ["NVDA"], source: channel.source,
  link: `https://www.youtube.com/watch?v=${id}`, thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` } satisfies VideoItem], fetchedAt: "2026-12-11T12:00:00Z" };

describe("video source recovery", () => {
  it("parses modern cards, canonicalizes links, deduplicates and labels estimated dates", () => {
    const items = parseVideoChannel(html, channel.source, now);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ id, title: 'Nvidia ($NVDA) AI chips: "growth" & demand', published: "2026-12-12T06:00:00.000Z", publishedEstimated: true,
      tickers: ["NVDA"], link: `https://www.youtube.com/watch?v=${id}` });
  });
  it("supports classic cards and does not invent an unknown upload date", () => {
    const classic = { videoRenderer: { videoId: id, title: { runs: [{ text: "Apple results" }] } } };
    const items = parseVideoChannel(`window["ytInitialData"] = ${JSON.stringify({ contents: [classic] })};`, channel.source, now);
    expect(items[0]).toMatchObject({ title: "Apple results", published: "", publishedEstimated: true });
  });
  it("rejects malformed JSON and invalid video IDs without executing scripts", () => {
    expect(parseVideoChannel('var ytInitialData = {broken};', channel.source, now)).toEqual([]);
    expect(parseVideoChannel(`var ytInitialData = ${JSON.stringify({ contents: [{ videoRenderer: { videoId: "bad", title: { simpleText: "Bad" } } }] })};`, channel.source, now)).toEqual([]);
  });
  it("falls back to the channel page after RSS returns 503", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("Unavailable", { status: 503 })).mockResolvedValueOnce(new Response(html));
    const result = await loadVideoChannel(channel, undefined, now, request);
    expect(result.listing.items).toHaveLength(1);
    expect(result).toMatchObject({ stale: false, refreshed: true });
    expect(request.mock.calls[1]?.[0]).toBe(`https://www.youtube.com/channel/${channel.channelId}/videos?hl=en`);
  });
  it("also falls back when RSS returns an empty or unrecognized feed", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValueOnce(new Response("<feed/>" )).mockResolvedValueOnce(new Response(html));
    expect((await loadVideoChannel(channel, undefined, now, request)).listing.items).toHaveLength(1);
  });
  it("retains the last good listing when both sources fail", async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async () => new Response("Unavailable", { status: 503 }));
    const result = await loadVideoChannel(channel, previous, now, request);
    expect(result).toEqual({ listing: previous, stale: true, refreshed: false });
  });
  it("does not overwrite good listings with a successful but empty page", async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async () => new Response("<html>Consent</html>"));
    expect(await loadVideoChannel(channel, previous, now, request)).toEqual({ listing: previous, stale: true, refreshed: false });
  });
  it("uses a fresh durable listing without contacting YouTube", async () => {
    const request = vi.fn<typeof fetch>();
    const fresh = { ...previous, fetchedAt: new Date(now - 60_000).toISOString() };
    expect(await loadVideoChannel(channel, fresh, now, request)).toEqual({ listing: fresh, stale: false, refreshed: false });
    expect(request).not.toHaveBeenCalled();
  });
  it("reports failure rather than no matches when no last-good listing exists", async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async () => new Response("Unavailable", { status: 503 }));
    await expect(loadVideoChannel(channel, undefined, now, request)).rejects.toThrow("HTTP 503");
  });
});