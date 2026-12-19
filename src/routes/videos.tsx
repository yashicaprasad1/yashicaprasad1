import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/videos")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => ({
    ...(typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
  }),
  beforeLoad: ({ search }) => { throw redirect({ to: "/news", search: { ...search, view: "videos" }, replace: true }); },
});