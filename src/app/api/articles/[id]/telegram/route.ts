import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendArticleToTelegram } from "@/lib/agents/telegram";
import { getRuntimeConfig } from "@/lib/settings";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const article = await prisma.article.findUnique({ where: { id } });
  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const config = await getRuntimeConfig();
  const result = await sendArticleToTelegram(article, config);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 400 });
  }

  const updated = await prisma.article.update({
    where: { id },
    data: {
      telegramSentAt: new Date(),
      telegramMessageId: result.messageId ?? null,
    },
  });

  return NextResponse.json({ ok: true, messageId: result.messageId, article: updated });
}
