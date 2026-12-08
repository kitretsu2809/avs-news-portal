function safeHttpUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "http:" || u.protocol === "https:") {
      return u.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function resolveSiteOrigin(siteUrl?: string | null): string {
  const raw = (siteUrl || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return `${parsed.protocol}//${parsed.host}`;
    }
  } catch {
    // Fallback below
  }
  return "http://localhost:3000";
}

/**
 * Resolves an article imageUrl into an absolute raster image URL suitable for
 * WhatsApp/Open Graph crawlers (converts .svg broadsheet covers to -tg.png).
 */
export function resolveShareImageUrl(
  imageUrl?: string | null,
  siteUrl?: string | null
): string | null {
  const raw = (imageUrl || "").trim();
  if (!raw) return null;

  const raster = raw.replace(/\.svg(\?.*)?$/i, "-tg.png$1");
  if (raster.startsWith("/")) {
    return safeHttpUrl(`${resolveSiteOrigin(siteUrl)}${raster}`);
  }
  return safeHttpUrl(raster);
}

/**
 * Replaces stale localhost origins inside a stored whatsappPost with the live browser origin.
 */
export function resolveLiveWhatsAppText(whatsappPost: string, liveOrigin?: string): string {
  if (!liveOrigin) return whatsappPost;
  return whatsappPost.replace(/https?:\/\/localhost:\d+/gi, liveOrigin.replace(/\/+$/, ""));
}
