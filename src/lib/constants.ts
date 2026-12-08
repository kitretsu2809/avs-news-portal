export const NEWS_CATEGORIES = [
  "National",
  "World",
  "States",
  "Business",
  "Sci-Tech",
  "Opinion",
  "Sport",
  "Culture",
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export const JOURNALISTIC_TONES = [
  "Authoritative Broadsheet (The Hindu Style)",
  "Analytical Policy Brief",
  "Breaking News Wire",
  "Explainer & Deep Dive",
  "Business & Markets Desk",
] as const;

export const GEMINI_TEXT_MODEL_PRESETS = [
  { id: "gemini-3.5-flash-lite", label: "gemini-3.5-flash-lite (Free Tier • Fast & Reliable)" },
  { id: "gemini-3.5-flash", label: "gemini-3.5-flash (Free Tier • Deep Analysis)" },
  { id: "gemini-3.6-flash", label: "gemini-3.6-flash (Free Tier • High Reasoning)" },
  { id: "gemini-3.8-flash", label: "gemini-3.8-flash (Free Tier • Flagship Flash)" },
  { id: "gemini-3.1-flash-lite", label: "gemini-3.1-flash-lite (Free Tier • High Quota)" },
];

export const GEMINI_IMAGE_MODEL_PRESETS = [
  {
    id: "built-in-editorial-card",
    label: "built-in-editorial-card (100% Free • Local Broadsheet SVG + PNG)",
  },
  {
    id: "gemini-3.1-flash-image-preview",
    label: "gemini-3.1-flash-image-preview (Gemini Native Image • Requires Image Quota/Billing)",
  },
  {
    id: "gemini-2.5-flash-image",
    label: "gemini-2.5-flash-image (Gemini 2.5 Native Image • Requires Image Quota/Billing)",
  },
  {
    id: "gemini-2.0-flash-exp-image-generation",
    label: "gemini-2.0-flash-exp-image-generation (Experimental Image Gen)",
  },
];

export const DEFAULT_RSS_FEEDS = [
  "https://www.thehindu.com/news/national/feeder/default.rss",
  "https://www.thehindu.com/business/feeder/default.rss",
  "https://www.thehindu.com/sci-tech/technology/feeder/default.rss",
  "https://feeds.bbci.co.uk/news/world/rss.xml",
];

export function categoryToSlug(category: string): string {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function slugToCategory(slug: string): string {
  const normalized = slug.toLowerCase();
  const match = NEWS_CATEGORIES.find((c) => categoryToSlug(c) === normalized);
  return match ?? "National";
}
