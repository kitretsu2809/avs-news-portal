import { XMLParser } from "fast-xml-parser";
import { DEFAULT_RSS_FEEDS } from "../constants";
import { prisma } from "../prisma";
import { ResearchQueryParams, ResearchSourceItem } from "./types";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
});

export function splitCsvList(input?: string | null): string[] {
  if (!input) return [];
  return input
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractDirectUrl(rawLink: string): string {
  try {
    const u = new URL(rawLink);
    if (u.hostname.includes("bing.com") && u.pathname.includes("apiclick.aspx")) {
      const target = u.searchParams.get("url");
      if (target && target.startsWith("http")) return target;
    }
  } catch {
    // keep rawLink
  }
  return rawLink;
}

function resolveMaybeRelative(candidate: string | undefined, baseUrl: string): string | undefined {
  if (!candidate) return undefined;
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.startsWith("data:")) return undefined;
  try {
    const abs = new URL(trimmed, baseUrl).toString();
    if (!abs.startsWith("http")) return undefined;
    return abs;
  } catch {
    return undefined;
  }
}

function isBadImage(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes("rsslogo") ||
    lower.includes("favicon") ||
    lower.includes("sprite") ||
    lower.includes("1x1") ||
    lower.includes("pixel") ||
    lower.includes("googleusercontent.com") ||
    lower.includes("lh3.googleusercontent.com/j6_ulbf")
  );
}

function buildSearchRssUrls(params: ResearchQueryParams): string[] {
  const urls: string[] = [];
  const terms = [
    ...params.topics,
    ...params.people,
    ...params.locations,
    ...params.keywords,
  ].filter(Boolean);

  if (terms.length > 0) {
    // Concise keyword queries work best on Bing News RSS & Google News RSS
    const shortTopics = params.topics
      .flatMap((t) => t.split(/\s+/))
      .filter((w) => w.length > 3)
      .slice(0, 4)
      .join(" ");
    const loc = params.locations[0] || "";
    const topPeople = params.people.slice(0, 2);

    const primaryQuery = [shortTopics, topPeople[0], loc].filter(Boolean).join(" ").trim();
    if (primaryQuery) {
      urls.push(
        `https://www.bing.com/news/search?q=${encodeURIComponent(primaryQuery)}&format=rss&mkt=en-in`
      );
      urls.push(
        `https://news.google.com/rss/search?q=${encodeURIComponent(primaryQuery)}&hl=en-IN&gl=IN&ceid=IN:en`
      );
    }

    for (const person of params.people.slice(0, 3)) {
      const q = `${person} ${loc}`.trim();
      urls.push(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&mkt=en-in`);
      urls.push(
        `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`
      );
    }

    if (params.keywords.length > 0) {
      const kwQ = `${params.keywords.slice(0, 3).join(" ")} ${loc}`.trim();
      urls.push(`https://www.bing.com/news/search?q=${encodeURIComponent(kwQ)}&format=rss&mkt=en-in`);
    }
  } else {
    const q = `${params.category} India world news`;
    urls.push(`https://www.bing.com/news/search?q=${encodeURIComponent(q)}&format=rss&mkt=en-in`);
    urls.push(
      `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`
    );
  }

  return Array.from(new Set(urls));
}

async function fetchRssFeed(url: string): Promise<ResearchSourceItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        Accept: "application/rss+xml, application/xml, text/xml, */*",
      },
    });
    clearTimeout(timer);

    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = xmlParser.parse(xml);

    const rssItems = parsed?.rss?.channel?.item;
    const channelTitle = String(parsed?.rss?.channel?.title || new URL(url).hostname);
    if (rssItems) {
      const list = Array.isArray(rssItems) ? rssItems : [rssItems];
      return list
        .slice(0, 15)
        .map((item: Record<string, unknown>) => {
          const rawTitle = stripHtml(String(item.title ?? ""))
            .replace(/\s+-\s+[^-]+$/, "")
            .trim();
          const rawLink = extractDirectUrl(String(item.link ?? "").trim());
          const sourceField =
            typeof item["News:Source"] === "string"
              ? String(item["News:Source"])
              : typeof item.source === "object" && item.source !== null
                ? String((item.source as Record<string, unknown>)["#text"] ?? channelTitle)
                : String(item.source ?? channelTitle);

          let rawDesc = stripHtml(String(item.description ?? item["content:encoded"] ?? ""));
          if (rawDesc.toLowerCase().startsWith(rawTitle.toLowerCase())) {
            rawDesc = rawDesc.slice(rawTitle.length).trim();
          }
          if (sourceField && rawDesc.endsWith(sourceField)) {
            rawDesc = rawDesc.slice(0, -sourceField.length).trim();
          }

          // Extract RSS media image/video
          let imageUrl: string | undefined;
          let videoUrl: string | undefined;

          const newsImg = item["News:Image"];
          if (typeof newsImg === "string" && newsImg.startsWith("http")) {
            imageUrl = newsImg;
          }

          const mediaThumb = item["media:thumbnail"] as Record<string, unknown> | undefined;
          if (!imageUrl && mediaThumb?.["@_url"]) {
            imageUrl = String(mediaThumb["@_url"]);
          }

          const mediaContent = item["media:content"] as
            | Record<string, unknown>
            | Array<Record<string, unknown>>
            | undefined;
          const mediaList = Array.isArray(mediaContent)
            ? mediaContent
            : mediaContent
              ? [mediaContent]
              : [];
          for (const mc of mediaList) {
            const mcUrl = String(mc["@_url"] ?? "");
            const mcType = String(mc["@_type"] ?? "").toLowerCase();
            const mcMedium = String(mc["@_medium"] ?? "").toLowerCase();
            if (mcUrl.startsWith("http")) {
              if (mcMedium === "video" || mcType.startsWith("video/") || mcUrl.endsWith(".mp4")) {
                videoUrl = videoUrl || mcUrl;
              } else if (!imageUrl) {
                imageUrl = mcUrl;
              }
            }
          }

          const enclosure = item.enclosure as Record<string, unknown> | undefined;
          if (enclosure?.["@_url"]) {
            const eUrl = String(enclosure["@_url"]);
            const eType = String(enclosure["@_type"] ?? "").toLowerCase();
            if (eType.startsWith("video/") || eUrl.endsWith(".mp4")) {
              videoUrl = videoUrl || eUrl;
            } else if (eType.startsWith("image/") && !imageUrl) {
              imageUrl = eUrl;
            }
          }

          if (imageUrl && isBadImage(imageUrl)) imageUrl = undefined;

          return {
            title: rawTitle,
            url: rawLink,
            source: sourceField.replace(/ - BingNews$/i, "") || channelTitle,
            publishedAt: String(item.pubDate ?? new Date().toISOString()),
            snippet: rawDesc.slice(0, 700),
            score: 1,
            imageUrl,
            videoUrl,
          };
        })
        .filter((i) => i.title && i.url);
    }

    // Atom feeds
    const atomEntries = parsed?.feed?.entry;
    if (atomEntries) {
      const list = Array.isArray(atomEntries) ? atomEntries : [atomEntries];
      return list
        .slice(0, 15)
        .map((entry: Record<string, unknown>) => {
          const linkObj = entry.link as Record<string, unknown> | Array<Record<string, unknown>> | undefined;
          let linkUrl = "";
          if (Array.isArray(linkObj)) {
            linkUrl = String(linkObj[0]?.["@_href"] ?? "");
          } else if (linkObj && typeof linkObj === "object") {
            linkUrl = String(linkObj["@_href"] ?? "");
          }
          return {
            title: stripHtml(String(entry.title ?? "")),
            url: linkUrl,
            source: String(parsed?.feed?.title ?? channelTitle),
            publishedAt: String(entry.updated ?? entry.published ?? new Date().toISOString()),
            snippet: stripHtml(String(entry.summary ?? entry.content ?? "")).slice(0, 700),
            score: 1,
          };
        })
        .filter((i) => i.title && i.url);
    }

    return [];
  } catch {
    return [];
  }
}

function extractMetaTag(html: string, attrName: string, attrValue: string): string | undefined {
  const re1 = new RegExp(
    `<meta[^>]*${attrName}=["']${attrValue}["'][^>]*content=["']([^"']+)["']`,
    "i"
  );
  const re2 = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${attrValue}["']`,
    "i"
  );
  return html.match(re1)?.[1] || html.match(re2)?.[1];
}

function normalizeVideoUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  // Filter non-video JS/HTML wrappers
  if (trimmed.includes("youtube.com/embed/") || trimmed.includes("youtube-nocookie.com/embed/")) {
    return trimmed.split("?")[0];
  }
  const ytWatch = trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytWatch) {
    return `https://www.youtube.com/watch?v=${ytWatch[1]}`;
  }
  if (/\.(mp4|webm|m3u8)(\?|$)/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

async function enrichSnippetFromPage(item: ResearchSourceItem): Promise<ResearchSourceItem> {
  if (item.url.includes("news.google.com/rss/")) {
    return item;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(item.url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,*/*",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return item;
    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("text/html")) return item;

    const finalUrl = res.url || item.url;
    const html = (await res.text()).slice(0, 140000);

    // 1. Extract Video (Priority!)
    let videoUrl = item.videoUrl;
    const ogVideo =
      extractMetaTag(html, "property", "og:video:secure_url") ||
      extractMetaTag(html, "property", "og:video:url") ||
      extractMetaTag(html, "property", "og:video") ||
      extractMetaTag(html, "name", "twitter:player");

    if (!videoUrl && ogVideo) {
      const abs = resolveMaybeRelative(ogVideo, finalUrl);
      if (abs) videoUrl = normalizeVideoUrl(abs) || (abs.endsWith(".mp4") ? abs : undefined);
    }

    if (!videoUrl) {
      const ytIframe = html.match(
        /<iframe[^>]+src=["'](https?:\/\/(?:www\.)?(?:youtube\.com|youtube-nocookie\.com)\/embed\/[A-Za-z0-9_-]+)[^"']*["']/i
      );
      if (ytIframe?.[1]) videoUrl = ytIframe[1];
    }

    if (!videoUrl) {
      const videoTag = html.match(/<(?:video|source)[^>]+src=["']([^"']+\.(?:mp4|webm|m3u8)[^"']*)["']/i);
      if (videoTag?.[1]) {
        videoUrl = resolveMaybeRelative(videoTag[1], finalUrl);
      }
    }

    if (!videoUrl) {
      const jsonLdVideo = html.match(/"(?:contentUrl|embedUrl)"\s*:\s*"(https?:[^"]+)"/i);
      if (jsonLdVideo?.[1]) {
        const unescaped = jsonLdVideo[1].replace(/\\\//g, "/");
        videoUrl = normalizeVideoUrl(unescaped);
      }
    }

    if (!videoUrl) {
      const ytLink = html.match(/https?:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)[A-Za-z0-9_-]{6,}/i);
      if (ytLink?.[0]) {
        videoUrl = normalizeVideoUrl(ytLink[0]);
      }
    }

    // 2. Extract Image
    let imageUrl = item.imageUrl;
    const ogImg =
      extractMetaTag(html, "property", "og:image") ||
      extractMetaTag(html, "name", "twitter:image") ||
      extractMetaTag(html, "property", "og:image:secure_url");
    if (ogImg) {
      const absImg = resolveMaybeRelative(ogImg, finalUrl);
      if (absImg && !isBadImage(absImg)) {
        imageUrl = absImg;
      }
    }

    // 3. Extract multi-paragraph article content for cross-source analysis
    const paragraphs = Array.from(html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi))
      .map((m) => stripHtml(m[1]))
      .filter(
        (p) =>
          p.length > 55 &&
          !/cookie|subscribe|newsletter|copyright|all rights reserved|sign in|javascript/i.test(p)
      )
      .slice(0, 10);

    const bodyText = paragraphs.join("\n\n").slice(0, 2200);

    return {
      ...item,
      url: finalUrl,
      imageUrl,
      videoUrl,
      snippet: bodyText.length > item.snippet.length ? `${item.snippet}\n\n${bodyText}`.trim() : item.snippet,
    };
  } catch {
    return item;
  }
}

export async function runNewsResearch(
  params: ResearchQueryParams,
  onLog?: (msg: string) => void
): Promise<ResearchSourceItem[]> {
  const searchUrls = buildSearchRssUrls(params);
  const customUrls = params.rssFeeds.length > 0 ? params.rssFeeds : DEFAULT_RSS_FEEDS.slice(0, 2);
  const allFeedUrls = Array.from(new Set([...searchUrls, ...customUrls]));

  onLog?.(`Querying ${allFeedUrls.length} live news search & publisher RSS feeds...`);

  const feedResults = await Promise.all(allFeedUrls.map((u) => fetchRssFeed(u)));
  const rawItems = feedResults.flat();

  onLog?.(`Collected ${rawItems.length} raw candidate reports across multiple outlets.`);

  const existingArticles = await prisma.article.findMany({
    select: { title: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const existingTitleSet = new Set(existingArticles.map((a) => a.title.toLowerCase().trim()));

  const seenTitles = new Set<string>();
  const positiveTerms = [
    ...params.topics.flatMap((t) => t.split(/\s+/).filter((w) => w.length > 3)),
    ...params.people,
    ...params.locations,
    ...params.keywords,
  ]
    .map((t) => t.toLowerCase())
    .filter(Boolean);
  const negativeTerms = params.excludeKeywords.map((t) => t.toLowerCase()).filter(Boolean);

  const scored: ResearchSourceItem[] = [];
  for (const item of rawItems) {
    const normTitle = item.title.toLowerCase().trim();
    if (!normTitle || seenTitles.has(normTitle) || existingTitleSet.has(normTitle)) continue;
    seenTitles.add(normTitle);

    const haystack = `${item.title} ${item.snippet}`.toLowerCase();
    if (negativeTerms.some((neg) => haystack.includes(neg))) {
      continue;
    }

    let score = 1;
    // Prefer direct publisher URLs over Google News JS wrapper links so we can extract full text & media
    if (!item.url.includes("news.google.com/rss/")) score += 5;
    if (item.videoUrl) score += 2;
    if (/^(video|watch|live updates?|highlights?)\s*[:|]/i.test(item.title)) {
      score -= 2;
    }
    for (const term of positiveTerms) {
      if (item.title.toLowerCase().includes(term)) score += 4;
      else if (haystack.includes(term)) score += 2;
    }
    scored.push({ ...item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const topCandidates = scored.slice(0, Math.max(8, params.maxArticles * 5));

  onLog?.(`Ranked top ${topCandidates.length} reports; extracting full text, videos & images from source sites...`);

  const enriched = await Promise.all(topCandidates.slice(0, 8).map((c) => enrichSnippetFromPage(c)));
  const finalSources = [...enriched, ...topCandidates.slice(8)];

  const videoCount = finalSources.filter((s) => Boolean(s.videoUrl)).length;
  const imgCount = finalSources.filter((s) => Boolean(s.imageUrl)).length;
  onLog?.(`Extracted ${videoCount} video source(s) and ${imgCount} article image(s) from publisher sites.`);

  return finalSources;
}
