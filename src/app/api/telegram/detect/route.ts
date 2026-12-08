import { NextRequest, NextResponse } from "next/server";
import { detectTelegramChats } from "@/lib/agents/telegram";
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

  const result = await detectTelegramChats(botToken);
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
