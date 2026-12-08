import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRuntimeConfig, getSystemSettingsRecord, maskSecret } from "@/lib/settings";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const dbSettings = await getSystemSettingsRecord();
  const runtime = await getRuntimeConfig();

  return NextResponse.json({
    settings: {
      siteName: dbSettings.siteName,
      tagline: dbSettings.tagline,
      edition: dbSettings.edition,
      autoPilot: dbSettings.autoPilot,
      autoSendTelegram: dbSettings.autoSendTelegram,
      telegramBotTokenMasked: maskSecret(runtime.telegramBotToken),
      hasTelegramBotToken: Boolean(runtime.telegramBotToken),
      telegramChatId: runtime.telegramChatId,
      geminiApiKeyMasked: maskSecret(runtime.geminiApiKey),
      hasGeminiApiKey: Boolean(runtime.geminiApiKey),
      geminiModel: dbSettings.geminiModel,
      imageModel: dbSettings.imageModel,
      cronIntervalMinutes: dbSettings.cronIntervalMinutes,
      breakingTickerEnabled: dbSettings.breakingTickerEnabled,
    },
  });
}

export async function PATCH(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();

  const data: Record<string, unknown> = {};
  if (body.siteName !== undefined) data.siteName = String(body.siteName).trim() || "THE AVS CHRONICLE";
  if (body.tagline !== undefined) data.tagline = String(body.tagline).trim();
  if (body.edition !== undefined) data.edition = String(body.edition).trim();
  if (body.autoPilot !== undefined) data.autoPilot = Boolean(body.autoPilot);
  if (body.autoSendTelegram !== undefined) data.autoSendTelegram = Boolean(body.autoSendTelegram);
  if (body.telegramChatId !== undefined) data.telegramChatId = String(body.telegramChatId).trim();
  if (body.geminiModel !== undefined) data.geminiModel = String(body.geminiModel).trim();
  if (body.imageModel !== undefined) data.imageModel = String(body.imageModel).trim();
  if (body.cronIntervalMinutes !== undefined) {
    data.cronIntervalMinutes = Math.max(5, Number(body.cronIntervalMinutes) || 60);
  }
  if (body.breakingTickerEnabled !== undefined) {
    data.breakingTickerEnabled = Boolean(body.breakingTickerEnabled);
  }

  // Only update secrets if user typed a new non-masked value
  if (
    typeof body.telegramBotToken === "string" &&
    body.telegramBotToken.trim() &&
    !body.telegramBotToken.includes("••••")
  ) {
    data.telegramBotToken = body.telegramBotToken.trim();
  }
  if (
    typeof body.geminiApiKey === "string" &&
    body.geminiApiKey.trim() &&
    !body.geminiApiKey.includes("••••")
  ) {
    data.geminiApiKey = body.geminiApiKey.trim();
  }

  await prisma.systemSettings.upsert({
    where: { id: 1 },
    update: data,
    create: { id: 1, ...data },
  });

  const runtime = await getRuntimeConfig();
  return NextResponse.json({
    ok: true,
    hasGeminiApiKey: Boolean(runtime.geminiApiKey),
    hasTelegramBotToken: Boolean(runtime.telegramBotToken),
  });
}
