import { ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatFullDate } from "@/lib/date-format";
import type { VideoItem } from "@/lib/videos";

interface VideoPlayerDialogProps {
  video: VideoItem | null;
  onClose: () => void;
}

/** Accessible inline YouTube player; closing the dialog unmounts the iframe and stops audio. */
export function VideoPlayerDialog({ video, onClose }: VideoPlayerDialogProps) {
  return (
    <Dialog open={video !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-3xl gap-4 p-4 sm:p-6">
        {video && (
          <>
            <div className="aspect-video w-full overflow-hidden rounded-md bg-muted">
              <iframe
                key={video.id}
                src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1`}
                title={`Video player: ${video.title}`}
                className="h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            <DialogHeader>
              <DialogTitle className="pr-6 leading-snug">{video.title}</DialogTitle>
              <DialogDescription>{video.source} · {video.published ? `${video.publishedEstimated ? "Approximate upload date: " : ""}${formatFullDate(video.published)}` : "Upload date unavailable"}</DialogDescription>
            </DialogHeader>
            <a href={video.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
              Watch on YouTube <ExternalLink className="h-3.5 w-3.5" aria-hidden /><span className="sr-only">(opens in new tab)</span>
            </a>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
