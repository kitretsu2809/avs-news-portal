import { prisma } from "./prisma";

export interface RuntimeConfig {
  siteName: string;
  tagline: string;
  edition: string;
  autoPilot: boolean;
  autoSendTelegram: boolean;
  telegramBotToken: string;
  telegramChatId: string;
  geminiApiKey: string;
  geminiModel: string;
  imageModel: string;
  cronIntervalMinutes: number;
  breakingTickerEnabled: boolean;
  siteUrl: string;
}

export function maskSecret(secret?: string | null): string {
  if (!secret || secret.trim().length === 0) return "";
  const trimmed = secret.trim();
  if (trimmed.length <= 8) return "••••••••";
  return `••••••••${trimmed.slice(-4)}`;
}

export async function getSystemSettingsRecord() {
  let settings = await prisma.systemSettings.findUnique({ where: { id: 1 } });
  if (!settings) {
    settings = await prisma.systemSettings.create({
      data: {
        id: 1,
        siteName: process.env.NEXT_PUBLIC_SITE_NAME || "THE AVS CHRONICLE",
        tagline: "Trusted Reporting. Sharp Analysis. National & Global Perspectives.",
        edition: "INDIA & WORLD EDITION",
        autoPilot: false,
        autoSendTelegram: true,
        geminiModel: process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite",
        imageModel: process.env.GEMINI_IMAGE_MODEL || "built-in-editorial-card",
      },
    });
  }
  return settings;
}

export async function getRuntimeConfig(): Promise<RuntimeConfig> {
  const settings = await getSystemSettingsRecord();
  return {
    siteName: settings.siteName || process.env.NEXT_PUBLIC_SITE_NAME || "THE AVS CHRONICLE",
    tagline: settings.tagline,
    edition: settings.edition,
    autoPilot: settings.autoPilot,
    autoSendTelegram: settings.autoSendTelegram,
    telegramBotToken: (settings.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || "").trim(),
    telegramChatId: (settings.telegramChatId || process.env.TELEGRAM_CHAT_ID || "").trim(),
    geminiApiKey: (settings.geminiApiKey || process.env.GEMINI_API_KEY || "").trim(),
    geminiModel: (settings.geminiModel || process.env.GEMINI_TEXT_MODEL || "gemini-3.5-flash-lite").trim(),
    imageModel: (settings.imageModel || process.env.GEMINI_IMAGE_MODEL || "built-in-editorial-card").trim(),
    cronIntervalMinutes: settings.cronIntervalMinutes || 60,
    breakingTickerEnabled: settings.breakingTickerEnabled,
    siteUrl: (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, ""),
  };
}
