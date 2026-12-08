import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertSafePublicUrl } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const parameters = await prisma.agentParameter.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { articles: true, runs: true } },
    },
  });
  return NextResponse.json({ parameters });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) {
    return NextResponse.json({ error: "Parameter profile name is required." }, { status: 400 });
  }

  const rawFeeds = String(body.rssFeeds || "")
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  for (const feedUrl of rawFeeds) {
    try {
      await assertSafePublicUrl(feedUrl);
    } catch (err) {
      return NextResponse.json(
        { error: `Invalid RSS Feed URL (${feedUrl}): ${err instanceof Error ? err.message : "unsafe URL"}` },
        { status: 400 }
      );
    }
  }

  const parameter = await prisma.agentParameter.create({
    data: {
      name,
      description: body.description ? String(body.description) : null,
      topics: String(body.topics || ""),
      people: String(body.people || ""),
      locations: String(body.locations || ""),
      keywords: String(body.keywords || ""),
      excludeKeywords: String(body.excludeKeywords || ""),
      category: String(body.category || "National"),
      tone: String(body.tone || "Authoritative Broadsheet (The Hindu Style)"),
      language: String(body.language || "English"),
      rssFeeds: rawFeeds.join("\n"),
      maxArticlesPerRun: Math.min(Math.max(Number(body.maxArticlesPerRun) || 2, 1), 5),
      isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
    },
  });

  return NextResponse.json({ parameter }, { status: 201 });
}
