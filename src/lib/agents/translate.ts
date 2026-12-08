import { GoogleGenAI, Type } from "@google/genai";
import { parseTranslations, SupportedLang, TranslationsMap } from "../i18n";
import { prisma } from "../prisma";
import { getRuntimeConfig } from "../settings";
import { formatWhatsAppPost } from "./whatsapp";

function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const idx = text.indexOf("{");
  return idx !== -1 ? text.slice(idx).trim() : text.trim();
}

export async function ensureArticleTranslations(article: {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string;
  content: string;
  category: string;
  dateline: string;
  tags: string;
  isBreaking: boolean;
  whatsappPost: string;
  translations: string;
}): Promise<TranslationsMap> {
  const existing = parseTranslations(article.translations);
  if (existing.mr && existing.hi && existing.en) {
    return existing;
  }

  const config = await getRuntimeConfig();
  if (!config.geminiApiKey) {
    return existing;
  }

  const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
  const models = Array.from(
    new Set(
      [
        config.geminiModel &&
        !config.geminiModel.includes("tts") &&
        !config.geminiModel.includes("2.5") &&
        !config.geminiModel.includes("2.0")
          ? config.geminiModel
          : "",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash",
        "gemini-3.6-flash",
      ].filter(Boolean)
    )
  );

  const articleUrl = `${config.siteUrl}/news/${article.slug}`;
  const tags = article.tags
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length >= 2 && s.length <= 28);

  const prompt = `Translate and adapt the following broadsheet news article accurately into ALL THREE languages:
1. Marathi ("mr") — natural, formal broadsheet Marathi journalism style (like Loksatta / Sakal / Maharashtra Times).
2. Hindi ("hi") — natural, formal broadsheet Hindi journalism style.
3. English ("en") — crisp, authoritative broadsheet English (The Hindu style).

Rules:
- Keep all facts, numbers, people names, and outlet attributions 100% accurate.
- Keep Markdown headings (### ...) separated by blank lines (\\n\\n).
- Do NOT write "DATELINE:" inside "content"; start the first paragraph directly with the bold city name (e.g. **नागपूर:** ...).

Source Article:
Title: ${article.title}
Subtitle: ${article.subtitle || ""}
Dateline: ${article.dateline}
Summary: ${article.summary}
Content:
${article.content}`;

  for (const model of models) {
    try {
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mr: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  dateline: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ["title", "subtitle", "dateline", "summary", "content"],
              },
              hi: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  dateline: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ["title", "subtitle", "dateline", "summary", "content"],
              },
              en: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  dateline: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  content: { type: Type.STRING },
                },
                required: ["title", "subtitle", "dateline", "summary", "content"],
              },
            },
            required: ["mr", "hi", "en"],
          },
        },
      });

      const parsed = JSON.parse(extractJson(res.text || "{}"));
      const nextMap: TranslationsMap = { ...existing };

      for (const code of ["mr", "hi", "en"] as SupportedLang[]) {
        const block = parsed[code];
        if (block?.title && block?.content) {
          nextMap[code] = {
            title: String(block.title).trim(),
            subtitle: String(block.subtitle || "").trim(),
            dateline: String(block.dateline || article.dateline).trim(),
            summary: String(block.summary || "").trim(),
            content: String(block.content).trim(),
            whatsappPost: formatWhatsAppPost({
              siteName: config.siteName,
              category: article.category,
              dateline: String(block.dateline || article.dateline).trim(),
              title: String(block.title).trim(),
              summary: String(block.summary || "").trim(),
              articleUrl,
              tags,
              isBreaking: article.isBreaking,
            }),
          };
        }
      }

      if (nextMap.mr || nextMap.hi || nextMap.en) {
        await prisma.article.update({
          where: { id: article.id },
          data: {
            translations: JSON.stringify(nextMap),
            // Make Marathi the default primary fields if available
            ...(nextMap.mr
              ? {
                  title: nextMap.mr.title,
                  subtitle: nextMap.mr.subtitle,
                  summary: nextMap.mr.summary,
                  content: nextMap.mr.content,
                  dateline: nextMap.mr.dateline,
                  whatsappPost: nextMap.mr.whatsappPost,
                }
              : {}),
          },
        });
      }

      return nextMap;
    } catch {
      // Try next model
    }
  }

  return existing;
}
