import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await req.json();

  const updated = await prisma.agentParameter.update({
    where: { id },
    data: {
      name: body.name !== undefined ? String(body.name) : undefined,
      description: body.description !== undefined ? String(body.description) : undefined,
      topics: body.topics !== undefined ? String(body.topics) : undefined,
      people: body.people !== undefined ? String(body.people) : undefined,
      locations: body.locations !== undefined ? String(body.locations) : undefined,
      keywords: body.keywords !== undefined ? String(body.keywords) : undefined,
      excludeKeywords: body.excludeKeywords !== undefined ? String(body.excludeKeywords) : undefined,
      category: body.category !== undefined ? String(body.category) : undefined,
      tone: body.tone !== undefined ? String(body.tone) : undefined,
      language: body.language !== undefined ? String(body.language) : undefined,
      rssFeeds: body.rssFeeds !== undefined ? String(body.rssFeeds) : undefined,
      maxArticlesPerRun:
        body.maxArticlesPerRun !== undefined
          ? Math.min(Math.max(Number(body.maxArticlesPerRun) || 2, 1), 5)
          : undefined,
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
    },
  });

  return NextResponse.json({ parameter: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await prisma.agentParameter.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
