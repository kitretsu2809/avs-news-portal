export function formatWhatsAppPost(params: {
  siteName: string;
  category: string;
  dateline: string;
  title: string;
  summary: string;
  articleUrl: string;
  tags?: string[];
  isBreaking?: boolean;
}): string {
  const badge = params.isBreaking ? "🚨 *BREAKING NEWS*" : `📰 *${params.category.toUpperCase()} UPDATE*`;
  const tagLine =
    params.tags && params.tags.length > 0
      ? params.tags
          .slice(0, 4)
          .map((t) => `#${t.replace(/[^a-zA-Z0-9]/g, "")}`)
          .filter((t) => t.length > 1)
          .join(" ")
      : "#News #Updates";

  return [
    `${badge} | *${params.siteName}*`,
    ``,
    `*${params.title}*`,
    `📍 _${params.dateline}_`,
    ``,
    `${params.summary}`,
    ``,
    `🔗 Read full report: ${params.articleUrl}`,
    ``,
    `${tagLine}`,
  ].join("\n");
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
