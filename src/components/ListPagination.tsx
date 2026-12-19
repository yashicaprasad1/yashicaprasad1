import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ListPagination({ page, pages, total, start, count, onPage }: {
  page: number; pages: number; total: number; start: number; count: number; onPage: (page: number) => void;
}) {
  return <nav aria-label="List pagination" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
    <span className="text-muted-foreground">{total ? `${start + 1}–${start + count} of ${total} symbols` : "0 symbols"}</span>
    <div className="flex items-center gap-2">
      <Button variant="outline" size="icon" aria-label="Previous page" title="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}><ChevronLeft /></Button>
      <span className="min-w-20 text-center font-mono text-xs">{page} / {pages}</span>
      <Button variant="outline" size="icon" aria-label="Next page" title="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)}><ChevronRight /></Button>
    </div>
  </nav>;
}