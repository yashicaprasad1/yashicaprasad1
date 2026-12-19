import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getVideos = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({
    symbols: z.array(z.string().regex(/^[A-Z.\-^]{1,10}$/)).min(1).max(120),
    tab: z.string(),
  }).parse(data))
  .handler(async ({ data }) => {
    const { fetchVideos } = await import("./videos.server");
    const { filterVideos } = await import("./videos");
    const { parseNewsTab } = await import("./news");
    const { items, failed, stale, total } = await fetchVideos();
    return { items: filterVideos(items, parseNewsTab(data.tab), data.symbols).slice(0, 60), failed, stale, total };
  });
