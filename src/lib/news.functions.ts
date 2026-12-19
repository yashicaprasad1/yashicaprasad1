import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getNews = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ symbols: z.array(z.string().regex(/^[A-Z.\-^]{1,10}$/)).min(1).max(120), earnings: z.boolean(), macro: z.boolean().optional(), tab: z.string().optional() }).parse(d))
  .handler(async ({ data }) => {
    const { fetchNews } = await import("./news.server");
    const { filterNews, parseNewsTab } = await import("./news");
    const { items, failed } = await fetchNews(data.symbols, data.macro ?? false, data.tab === "all");
    const list = filterNews(items, data.tab ? parseNewsTab(data.tab) : data.earnings ? "earnings" : undefined);
    return { items: data.tab === "all" ? list : list.slice(0, 60), failed, total: data.symbols.length };
  });
