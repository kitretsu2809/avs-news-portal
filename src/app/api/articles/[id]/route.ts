import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendArticleToTelegram } from "@/lib/agents/telegram";
import { getRuntimeConfig } from "@/lib/settings";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const article = await prisma.article.findFirst({
    where: { OR: [{ id }, { slug: id }] },
    include: { parameter: true, run: true },
  });
  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }
  return NextResponse.json({ article });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();

  const existing = await prisma.article.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  const nextStatus = body.status !== undefined ? String(body.status) : existing.status;
  const becomingPublished = nextStatus === "PUBLISHED" && existing.status !== "PUBLISHED";

  const updated = await prisma.article.update({
    where: { id },
    data: {
      title: body.title !== undefined ? String(body.title) : undefined,
      subtitle: body.subtitle !== undefined ? String(body.subtitle) : undefined,
      summary: body.summary !== undefined ? String(body.summary) : undefined,
      content: body.content !== undefined ? String(body.content) : undefined,
      whatsappPost: body.whatsappPost !== undefined ? String(body.whatsappPost) : undefined,
      category: body.category !== undefined ? String(body.category) : undefined,
      dateline: body.dateline !== undefined ? String(body.dateline).toUpperCase() : undefined,
      tags: body.tags !== undefined ? String(body.tags) : undefined,
      people: body.people !== undefined ? String(body.people) : undefined,
      locations: body.locations !== undefined ? String(body.locations) : undefined,
      isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : undefined,
      isBreaking: body.isBreaking !== undefined ? Boolean(body.isBreaking) : undefined,
      status: nextStatus,
      publishedAt: becomingPublished ? new Date() : undefined,
    },
  });

  // If transitioning to PUBLISHED and autoSendTelegram is enabled and not sent yet
  let telegramResult: { ok: boolean; messageId?: string; error?: string } | null = null;
  if (becomingPublished && !existing.telegramSentAt) {
    const config = await getRuntimeConfig();
    if (config.autoSendTelegram && config.telegramBotToken && config.telegramChatId) {
      telegramResult = await sendArticleToTelegram(updated, config);
      if (telegramResult.ok) {
        await prisma.article.update({
          where: { id: updated.id },
          data: {
            telegramSentAt: new Date(),
            telegramMessageId: telegramResult.messageId ?? null,
          },
        });
      }
    }
  }

  return NextResponse.json({ article: updated, telegramResult });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await prisma.article.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
