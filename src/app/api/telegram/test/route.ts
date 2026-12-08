import { NextRequest, NextResponse } from "next/server";
import { testTelegramBot } from "@/lib/agents/telegram";
import { getRuntimeConfig } from "@/lib/settings";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const config = await getRuntimeConfig();

  const botToken =
    typeof body.telegramBotToken === "string" &&
    body.telegramBotToken.trim() &&
    !body.telegramBotToken.includes("••••")
      ? body.telegramBotToken.trim()
      : config.telegramBotToken;

  const chatId =
    typeof body.telegramChatId === "string" && body.telegramChatId.trim()
      ? body.telegramChatId.trim()
      : config.telegramChatId;

  const result = await testTelegramBot(botToken, chatId);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
