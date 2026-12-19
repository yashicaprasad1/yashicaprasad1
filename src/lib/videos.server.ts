import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { mergeVideos, parseVideoAtom, parseVideoChannel, VIDEO_CHANNELS, type VideoItem } from "./videos";

const TTL = 10 * 60_000;
export interface ChannelListing { items: VideoItem[]; fetchedAt: string }

/** Failed or empty refreshes never replace the last successful listing. */
export async function loadVideoChannel(
  channel: (typeof VIDEO_CHANNELS)[number],
  previous: ChannelListing | undefined,
  now: number,
  request: typeof fetch = fetch,
): Promise<{ listing: ChannelListing; stale: boolean; refreshed: boolean }> {
  if (previous && now - Date.parse(previous.fetchedAt) < TTL) return { listing: previous, stale: false, refreshed: false };
  try {
    const get = async (url: string) => {
      const response = await request(url, { headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "en-US,en;q=0.9" }, signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`Video source HTTP ${response.status}`);
      return response.text();
    };
    let items: VideoItem[] = [];
    try { items = parseVideoAtom(await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channel.channelId}`), channel.source); } catch { /* Try the official channel page next. */ }
    if (!items.length) items = parseVideoChannel(await get(`https://www.youtube.com/channel/${channel.channelId}/videos?hl=en`), channel.source, now);
    if (!items.length) throw new Error("No usable channel entries");
    return { listing: { items: items.slice(0, 30), fetchedAt: new Date(now).toISOString() }, stale: false, refreshed: true };
  } catch (error) {
    console.error("video channel refresh", channel.source, error);
    if (previous?.items.length) return { listing: previous, stale: true, refreshed: false };
    throw error;
  }
}

/** Four fixed channels; durable public listings survive worker restarts and outages. */
export async function fetchVideos(): Promise<{ items: VideoItem[]; failed: number; stale: number; total: number }> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const db = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
      headers.set("apikey", key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data: rows, error } = await db.from("video_channel_cache").select("channel_id,items,fetched_at").in("channel_id", VIDEO_CHANNELS.map((channel) => channel.channelId));
  if (error) console.error("video cache read", error.message);
  const now = Date.now();
  const results = await Promise.allSettled(VIDEO_CHANNELS.map(async (channel) => {
    const row = rows?.find((entry) => entry.channel_id === channel.channelId);
    const previous = row ? { items: row.items as unknown as VideoItem[], fetchedAt: row.fetched_at } : undefined;
    const result = await loadVideoChannel(channel, previous, now);
    if (result.refreshed) {
      // Only server-fetched, canonical listings from allowlisted channels can be written.
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { error: writeError } = await supabaseAdmin.from("video_channel_cache").upsert({ channel_id: channel.channelId, items: result.listing.items as unknown as Json[], fetched_at: result.listing.fetchedAt });
      if (writeError) console.error("video cache write", writeError.message);
    }
    return result;
  }));
  const successful = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  return { items: mergeVideos(successful.map((result) => result.listing.items)), failed: results.length - successful.length,
    stale: successful.filter((result) => result.stale).length, total: VIDEO_CHANNELS.length };
}