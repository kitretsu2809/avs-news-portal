import { ExternalLink, PlayCircle } from "lucide-react";

function sanitizeUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function getYouTubeEmbedUrl(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] ? `https://www.youtube.com/embed/${m[1]}` : null;
}

export function ArticleMediaPlayer({
  title,
  imageUrl,
  videoUrl,
  caption,
}: {
  title: string;
  imageUrl?: string | null;
  videoUrl?: string | null;
  caption?: string | null;
}) {
  const safeVideoUrl = sanitizeUrl(videoUrl);
  if (!safeVideoUrl && !imageUrl) return null;

  const ytEmbed = safeVideoUrl ? getYouTubeEmbedUrl(safeVideoUrl) : null;
  const isDirectVideo = safeVideoUrl ? /\.(mp4|webm|ogg)(\?|$)/i.test(safeVideoUrl) : false;

  return (
    <figure className="my-6 border border-[#D4CFC5] bg-black">
      {ytEmbed ? (
        <div className="aspect-video w-full">
          <iframe
            src={ytEmbed}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>
      ) : isDirectVideo && safeVideoUrl ? (
        <video
          src={safeVideoUrl}
          poster={imageUrl || undefined}
          controls
          playsInline
          className="w-full aspect-video bg-black"
        />
      ) : safeVideoUrl ? (
        <div className="relative aspect-video w-full overflow-hidden bg-[#111827]">
          {imageUrl && (
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover opacity-80"
            />
          )}
          <a
            href={safeVideoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 hover:bg-black/35 text-white transition-colors p-4 text-center"
          >
            <PlayCircle className="w-14 h-14 text-white drop-shadow-md mb-2" />
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#B91C1C] text-xs font-bold uppercase tracking-wider rounded-sm">
              Watch Video Report
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>
        </div>
      ) : imageUrl ? (
        <img src={imageUrl} alt={title} className="w-full aspect-video object-cover bg-white" />
      ) : null}

      {caption && (
        <figcaption className="px-3.5 py-2 text-xs text-[#57534E] bg-[#F5F2EB] border-t border-[#E5E0D5]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
