"use client";

import { resolveLiveWhatsAppText } from "./share";

export type SharePhotoResult =
  | { mode: "shared" }
  | { mode: "downloaded" }
  | { mode: "cancelled" }
  | { mode: "link_only" };

function extensionFromMime(mime: string): string {
  const m = mime.toLowerCase();
  if (m.includes("png")) return "png";
  if (m.includes("webp")) return "webp";
  return "jpg";
}

/**
 * Shares an article's raster photo + WhatsApp post via the OS Web Share sheet
 * on supporting devices, or downloads the photo + copies the post on desktop.
 */
export async function shareArticlePhotoAndPost(options: {
  slug: string;
  title: string;
  whatsappPost: string;
}): Promise<SharePhotoResult> {
  const liveOrigin = typeof window !== "undefined" ? window.location.origin : undefined;
  const text = resolveLiveWhatsAppText(options.whatsappPost, liveOrigin);

  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Ignore clipboard restrictions
  }

  try {
    const res = await fetch(`/api/share-image/${encodeURIComponent(options.slug)}`);
    if (!res.ok) {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
      return { mode: "link_only" };
    }

    const blob = await res.blob();
    const mime = blob.type || "image/jpeg";
    const ext = extensionFromMime(mime);
    const filename = `${options.slug}.${ext}`;
    const file = new File([blob], filename, { type: mime });

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] }) &&
      typeof navigator.share === "function"
    ) {
      await navigator.share({
        title: options.title,
        text,
        files: [file],
      });
      return { mode: "shared" };
    }

    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    return { mode: "downloaded" };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      return { mode: "cancelled" };
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    return { mode: "link_only" };
  }
}
