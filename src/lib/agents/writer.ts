import { GoogleGenAI, Type } from "@google/genai";
import { NEWS_CATEGORIES } from "../constants";
import {
  DraftedArticlePayload,
  ParsedCommandIntent,
  ResearchQueryParams,
  ResearchSourceItem,
} from "./types";

function extractJsonBlock(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const startObj = text.indexOf("{");
  const startArr = text.indexOf("[");
  const start =
    startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
  if (start !== -1) return text.slice(start).trim();
  return text.trim();
}

export async function parseCommandToIntent(
  commandText: string,
  geminiApiKey?: string,
  geminiModel = "gemini-2.5-flash"
): Promise<ParsedCommandIntent> {
  const lower = commandText.toLowerCase();

  // Fast deterministic checks for operational commands
  if (/run\s+(all\s+)?active\s+param/i.test(lower) || /run\s+scheduled/i.test(lower)) {
    return {
      action: "RUN_ACTIVE_PARAMETERS",
      topics: [],
      people: [],
      locations: [],
      keywords: [],
      category: "National",
      tone: "Authoritative Broadsheet (The Hindu Style)",
      maxArticles: 2,
      sendToTelegram: lower.includes("telegram"),
      publishImmediately: lower.includes("publish"),
      summaryNote: "Executing all active saved research parameter profiles.",
    };
  }

  if (/publish\s+(all\s+)?drafts/i.test(lower)) {
    return {
      action: "PUBLISH_DRAFTS",
      topics: [],
      people: [],
      locations: [],
      keywords: [],
      category: "National",
      tone: "Authoritative Broadsheet (The Hindu Style)",
      maxArticles: 5,
      sendToTelegram: lower.includes("telegram"),
      publishImmediately: true,
      summaryNote: "Publishing pending draft articles and syncing distribution.",
    };
  }

  if (/send\s+(the\s+)?latest.*telegram/i.test(lower) && !lower.includes("research")) {
    return {
      action: "SEND_LATEST_TELEGRAM",
      topics: [],
      people: [],
      locations: [],
      keywords: [],
      category: "National",
      tone: "Authoritative Broadsheet (The Hindu Style)",
      maxArticles: 1,
      sendToTelegram: true,
      summaryNote: "Dispatching latest published story to Telegram bot.",
    };
  }

  if (geminiApiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey: geminiApiKey });
      const cmdModels = Array.from(
        new Set(
          [
            geminiModel && !geminiModel.toLowerCase().includes("tts") && !geminiModel.includes("2.5") && !geminiModel.includes("2.0")
              ? geminiModel
              : "",
            "gemini-3.5-flash-lite",
            "gemini-3.5-flash",
            "gemini-3.8-flash",
          ].filter(Boolean)
        )
      );

      for (const m of cmdModels) {
        try {
          const res = await ai.models.generateContent({
            model: m,
            contents: `You are the Chief Newsroom Orchestrator for an AI-automated news portal.
Parse the owner's command into structured JSON instructions.
Available categories: ${NEWS_CATEGORIES.join(", ")}.

Owner command: "${commandText}"

Rules:
- If the owner asks to research/write/create/find news, set action to "RESEARCH_AND_CREATE".
- Extract topics, people (full names), locations (cities, states, countries), and keywords.
- Set publishImmediately=true if the user says "publish", "post to website", "go live", or "auto".
- Set sendToTelegram=true if the user mentions "telegram", "bot", or "send to me".
- Set isBreaking=true if the user says "breaking" or "urgent".
- maxArticles should be between 1 and 4 (default 1 or 2).`,
            config: {
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  action: {
                    type: Type.STRING,
                    enum: [
                      "RESEARCH_AND_CREATE",
                      "RUN_ACTIVE_PARAMETERS",
                      "PUBLISH_DRAFTS",
                      "SEND_LATEST_TELEGRAM",
                    ],
                  },
                  topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                  people: { type: Type.ARRAY, items: { type: Type.STRING } },
                  locations: { type: Type.ARRAY, items: { type: Type.STRING } },
                  keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  category: { type: Type.STRING },
                  tone: { type: Type.STRING },
                  maxArticles: { type: Type.INTEGER },
                  publishImmediately: { type: Type.BOOLEAN },
                  sendToTelegram: { type: Type.BOOLEAN },
                  isBreaking: { type: Type.BOOLEAN },
                  summaryNote: { type: Type.STRING },
                },
                required: ["action", "topics", "people", "locations", "keywords", "category", "maxArticles", "summaryNote"],
              },
            },
          });

          const parsed = JSON.parse(extractJsonBlock(res.text || "{}"));
          return {
            action: parsed.action || "RESEARCH_AND_CREATE",
            topics: parsed.topics || [],
            people: parsed.people || [],
            locations: parsed.locations || [],
            keywords: parsed.keywords || [],
            category: NEWS_CATEGORIES.includes(parsed.category) ? parsed.category : "National",
            tone: parsed.tone || "Authoritative Broadsheet (The Hindu Style)",
            maxArticles: Math.min(Math.max(Number(parsed.maxArticles) || 1, 1), 4),
            publishImmediately: Boolean(parsed.publishImmediately),
            sendToTelegram: Boolean(parsed.sendToTelegram),
            isBreaking: Boolean(parsed.isBreaking),
            summaryNote: parsed.summaryNote || "Parsed command into newsroom research mission.",
          };
        } catch {
          // Try next command parser model
        }
      }
    } catch {
      // Fall through to heuristic parser
    }
  }

  // Heuristic parser fallback
  const detectedCategory =
    NEWS_CATEGORIES.find((c) => lower.includes(c.toLowerCase())) ||
    (lower.includes("tech") || lower.includes("ai") ? "Sci-Tech" : "National");

  const countMatch = lower.match(/(\d+)\s+(?:articles?|stories|news|posts?)/);
  const maxArticles = countMatch ? Math.min(Math.max(parseInt(countMatch[1], 10), 1), 4) : 1;

  const cleanedTopic = commandText
    .replace(/\b(research|write|create|draft|publish|send|to|telegram|website|whatsapp|breaking|news|story|stories|article|articles|about|on|for|me|please)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    action: "RESEARCH_AND_CREATE",
    topics: cleanedTopic ? [cleanedTopic] : [detectedCategory],
    people: [],
    locations: [],
    keywords: cleanedTopic ? cleanedTopic.split(" ").slice(0, 5) : [],
    category: detectedCategory,
    tone: "Authoritative Broadsheet (The Hindu Style)",
    maxArticles,
    publishImmediately: /\b(publish|post\s+to\s+site|go\s+live)\b/i.test(lower),
    sendToTelegram: /\b(telegram|bot|notify)\b/i.test(lower),
    isBreaking: /\b(breaking|urgent|flash)\b/i.test(lower),
    summaryNote: `Researching ${detectedCategory} stories on "${cleanedTopic || detectedCategory}".`,
  };
}

function cleanShortTags(rawTags: string[], fallbackCategory: string): string[] {
  const cleaned = rawTags
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && t.length <= 28 && t.split(/\s+/).length <= 3);
  if (cleaned.length > 0) return Array.from(new Set(cleaned)).slice(0, 5);
  return [fallbackCategory, "India", "Headlines"];
}

function buildFallbackArticle(
  source: ResearchSourceItem,
  clusterSources: ResearchSourceItem[],
  params: ResearchQueryParams
): DraftedArticlePayload {
  const cleanTitle = source.title.replace(/\s+-\s+[^-]+$/, "").trim();
  const dateline = (params.locations[0] || "NEW DELHI").toUpperCase();
  const firstPara = source.snippet.split(/\n\n/)[0]?.trim() || "";
  const summary =
    firstPara.length > 35
      ? firstPara.slice(0, 280).trim()
      : `${cleanTitle}, according to reports from ${source.source} and allied news dispatches.`;

  const sourceSections = clusterSources
    .slice(0, 4)
    .map((s) => {
      const cleanS = s.title.replace(/\s+-\s+[^-]+$/, "").trim();
      const detail = s.snippet
        .split(/\n\n/)
        .slice(0, 2)
        .join(" ")
        .slice(0, 420)
        .trim();
      return `**${s.source} — ${cleanS}:** ${detail || cleanS}`;
    })
    .join("\n\n");

  const outlets = Array.from(new Set(clusterSources.map((c) => c.source))).join(", ");
  const content = [
    `**${dateline}:** ${summary}`,
    "",
    "### Multi-Source Findings & Analysis",
    sourceSections,
    "",
    "### Broader Context & What to Watch Next",
    `Cross-referencing dispatches from ${outlets} underscores ongoing developments around ${
      params.people.slice(0, 3).join(", ") || cleanTitle
    }. Observers note that upcoming statements, legislative positioning, and alliance negotiations will clarify the next phase of developments.`,
  ].join("\n\n");

  return {
    title: cleanTitle,
    subtitle: `Multi-source report synthesising coverage from ${outlets}`,
    summary,
    content,
    whatsappPost: "",
    category: params.category || "National",
    dateline,
    tags: cleanShortTags(
      [...params.people, ...params.locations, ...params.keywords, ...params.topics],
      params.category || "National"
    ),
    people: params.people,
    locations: params.locations.length > 0 ? params.locations : [dateline],
    imagePrompt: `Editorial photojournalism illustration representing: ${cleanTitle}, muted broadsheet newspaper palette, sharp documentary style, no text`,
    imageCaption: `${cleanTitle} — ${source.source}`,
    readTimeMinutes: 4,
    isBreaking: false,
  };
}

export async function frameNewsArticles(
  params: ResearchQueryParams,
  sources: ResearchSourceItem[],
  geminiApiKey?: string,
  geminiModel = "gemini-3.5-flash-lite",
  onLog?: (msg: string) => void
): Promise<{ articles: DraftedArticlePayload[]; usedGemini: boolean }> {
  if (sources.length === 0) {
    return { articles: [], usedGemini: false };
  }

  const targetCount = Math.min(Math.max(params.maxArticles || 1, 1), 4);
  const topSources = sources.slice(0, Math.min(sources.length, Math.max(8, targetCount * 4)));

  if (!geminiApiKey) {
    onLog?.("No GEMINI_API_KEY configured; synthesizing multi-source wire report.");
    const drafts: DraftedArticlePayload[] = [];
    for (let i = 0; i < Math.min(targetCount, topSources.length); i++) {
      const primary = topSources[i];
      const cluster = topSources.slice(i, i + 4);
      drafts.push(buildFallbackArticle(primary, cluster, params));
    }
    return { articles: drafts, usedGemini: false };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const candidateModels = Array.from(
      new Set(
        [
          geminiModel &&
          !geminiModel.toLowerCase().includes("tts") &&
          !geminiModel.includes("2.5") &&
          !geminiModel.includes("2.0")
            ? geminiModel
            : "",
          "gemini-3.5-flash-lite",
          "gemini-3.5-flash",
          "gemini-3.6-flash",
          "gemini-3.8-flash",
          "gemini-3.1-flash-lite",
          "gemini-3-flash-preview",
        ].filter(Boolean)
      )
    );

    const sourceContext = topSources
      .map(
        (s, idx) =>
          `[Source ${idx + 1}] Title: ${s.title}\nOutlet: ${s.source}\nDate: ${s.publishedAt}\nURL: ${s.url}\nFull Extract:\n${s.snippet}`
      )
      .join("\n\n---\n\n");

    const prompt = `You are the Senior News Editor & Political/Policy Analyst at a prestigious multilingual broadsheet newspaper.
Synthesize and cross-analyze ALL relevant facts across the multiple independent research sources below to write ${targetCount} comprehensive, deeply analytical news article(s) in ALL THREE languages:
1. Marathi ("mr") — primary broadsheet Marathi edition (natural, authoritative journalistic Marathi like Loksatta / Sakal).
2. Hindi ("hi") — formal broadsheet Hindi edition.
3. English ("en") — crisp, measured broadsheet English (The Hindu style).

Research Focus:
- Topics / Question: ${params.topics.join(", ") || "General"}
- Key People: ${params.people.join(", ") || "As reported"}
- Locations: ${params.locations.join(", ") || "India & World"}
- Target Category: ${params.category}
- Editorial Tone: ${params.tone}

Journalistic & Formatting Rules (STRICT):
1. Cross-analyze information across MULTIPLE sources above (cite reporting outlets like WION, NDTV, The Hindu, Times of India, Indian Express, Free Press Journal, Outlook India, etc. inline in prose).
2. Structure each language's "content" (450–700 words) cleanly in Markdown:
   - Do NOT write the word "DATELINE:" inside "content". Start the opening paragraph directly with the city name in bold (e.g., **नागपूर:** ..., **नागपुर:** ..., **NAGPUR:** ...).
   - Always put a blank line (\\n\\n) BEFORE and AFTER every ### subheading so headings never merge into paragraphs!
   - Use 3 clear subheadings:
     * Cross-Source Developments & Reporting (in each language)
     * Strategic & Policy Analysis (in each language)
     * What Happens Next (in each language)
3. Never invent statistics, quotes, or facts not present in the provided sources.
4. Keep each tag concise in English (1 to 3 words, e.g. "Maharashtra", "Sharad Pawar", "Politics").
5. Craft a clean English "imageCaption" and concise 2-3 bullet "whatsappHighlights" in each language.

Research Sources:
${sourceContext}`;

    const langEditionSchema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        subtitle: { type: Type.STRING },
        dateline: { type: Type.STRING },
        summary: { type: Type.STRING },
        content: { type: Type.STRING },
        whatsappHighlights: { type: Type.STRING },
      },
      required: ["title", "subtitle", "dateline", "summary", "content", "whatsappHighlights"],
    };

    let resText = "";
    let lastModelErr: unknown = null;
    for (const modelToTry of candidateModels) {
      try {
        onLog?.(`Invoking ${modelToTry} to synthesize ${targetCount} multilingual (Marathi/Hindi/English) report(s)...`);
        const res = await ai.models.generateContent({
          model: modelToTry,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                articles: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      mr: langEditionSchema,
                      hi: langEditionSchema,
                      en: langEditionSchema,
                      category: { type: Type.STRING },
                      tags: { type: Type.ARRAY, items: { type: Type.STRING } },
                      people: { type: Type.ARRAY, items: { type: Type.STRING } },
                      locations: { type: Type.ARRAY, items: { type: Type.STRING } },
                      imagePrompt: { type: Type.STRING },
                      imageCaption: { type: Type.STRING },
                      readTimeMinutes: { type: Type.INTEGER },
                    },
                    required: [
                      "mr",
                      "hi",
                      "en",
                      "category",
                      "tags",
                      "imagePrompt",
                      "imageCaption",
                    ],
                  },
                },
              },
              required: ["articles"],
            },
          },
        });
        if (res.text) {
          resText = res.text;
          break;
        }
      } catch (modelErr) {
        lastModelErr = modelErr;
        onLog?.(
          `Model ${modelToTry} failed (${modelErr instanceof Error ? modelErr.message : "error"}); trying next fallback model...`
        );
      }
    }

    if (!resText) {
      throw lastModelErr || new Error("All candidate Gemini text models failed");
    }

    const parsed = JSON.parse(extractJsonBlock(resText || "{}"));
    const list = Array.isArray(parsed.articles) ? parsed.articles : [];

    const mapped: DraftedArticlePayload[] = list.slice(0, targetCount).map((a: Record<string, unknown>) => {
      const mr = (a.mr || {}) as Record<string, unknown>;
      const hi = (a.hi || {}) as Record<string, unknown>;
      const en = (a.en || {}) as Record<string, unknown>;
      const category = NEWS_CATEGORIES.includes(String(a.category) as (typeof NEWS_CATEGORIES)[number])
        ? String(a.category)
        : params.category || "National";

      const mrTitle = String(mr.title || en.title || "बातमी").trim();
      const mrSubtitle = String(mr.subtitle || en.subtitle || "").trim();
      const mrSummary = String(mr.summary || en.summary || "").trim();
      const mrContent = String(mr.content || en.content || "").trim();
      const mrDateline = String(mr.dateline || "मुंबई").trim();
      const mrWa = String(mr.whatsappHighlights || mrSummary).trim();

      return {
        title: mrTitle,
        subtitle: mrSubtitle,
        summary: mrSummary,
        content: mrContent,
        whatsappPost: mrWa,
        category,
        dateline: mrDateline,
        tags: cleanShortTags(
          Array.isArray(a.tags) ? a.tags.map(String) : [],
          category
        ),
        people: Array.isArray(a.people) ? a.people.map(String) : params.people,
        locations: Array.isArray(a.locations) ? a.locations.map(String) : params.locations,
        imagePrompt: String(a.imagePrompt || `Editorial news illustration: ${en.title || mrTitle}, no text`),
        imageCaption: String(a.imageCaption || String(en.title || mrTitle)),
        readTimeMinutes: Math.max(2, Number(a.readTimeMinutes) || 4),
        translations: {
          mr: {
            title: mrTitle,
            subtitle: mrSubtitle,
            dateline: mrDateline,
            summary: mrSummary,
            content: mrContent,
            whatsappPost: mrWa,
          },
          hi: {
            title: String(hi.title || mrTitle).trim(),
            subtitle: String(hi.subtitle || "").trim(),
            dateline: String(hi.dateline || "नई दिल्ली").trim(),
            summary: String(hi.summary || "").trim(),
            content: String(hi.content || "").trim(),
            whatsappPost: String(hi.whatsappHighlights || hi.summary || "").trim(),
          },
          en: {
            title: String(en.title || mrTitle).trim(),
            subtitle: String(en.subtitle || "").trim(),
            dateline: String(en.dateline || "NEW DELHI").toUpperCase(),
            summary: String(en.summary || "").trim(),
            content: String(en.content || "").trim(),
            whatsappPost: String(en.whatsappHighlights || en.summary || "").trim(),
          },
        },
      };
    });

    if (mapped.length === 0) {
      throw new Error("Gemini returned 0 articles");
    }

    return { articles: mapped, usedGemini: true };
  } catch (err) {
    onLog?.(
      `Gemini framing encountered an error (${err instanceof Error ? err.message : "unknown"}); falling back to structured RSS wire synthesis.`
    );
    const drafts: DraftedArticlePayload[] = [];
    for (let i = 0; i < Math.min(targetCount, topSources.length); i++) {
      drafts.push(buildFallbackArticle(topSources[i], topSources.slice(i, i + 3), params));
    }
    return { articles: drafts, usedGemini: false };
  }
}
