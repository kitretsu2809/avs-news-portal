import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { formatWhatsAppPost } from "@/lib/agents/whatsapp";
import { getRuntimeConfig } from "@/lib/settings";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const category = searchParams.get("category");
  const q = searchParams.get("q");
  const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);

  const where: Record<string, unknown> = {};
  if (status && status !== "ALL") where.status = status;
  if (category && category !== "ALL") where.category = category;
  if (q && q.trim()) {
    const term = q.trim();
    where.OR = [
      { title: { contains: term, mode: "insensitive" } },
      { summary: { contains: term, mode: "insensitive" } },
      { tags: { contains: term, mode: "insensitive" } },
      { people: { contains: term, mode: "insensitive" } },
      { locations: { contains: term, mode: "insensitive" } },
    ];
  }

  const articles = await prisma.article.findMany({
    where,
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    take: limit,
    include: { parameter: { select: { id: true, name: true } } },
  });

  return NextResponse.json({ articles });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const config = await getRuntimeConfig();

  const title = String(body.title || "").trim();
  const content = String(body.content || "").trim();
  if (!title || !content) {
    return NextResponse.json({ error: "Title and content are required." }, { status: 400 });
  }

  const slugBase = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
  const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
  const summary = String(body.summary || content.slice(0, 220)).trim();
  const category = String(body.category || "National");
  const dateline = String(body.dateline || "NEW DELHI").toUpperCase();
  const status = String(body.status || "DRAFT");

  const whatsappPost =
    String(body.whatsappPost || "").trim() ||
    formatWhatsAppPost({
      siteName: config.siteName,
      category,
      dateline,
      title,
      summary,
      articleUrl: `${config.siteUrl}/news/${slug}`,
      tags: String(body.tags || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      isBreaking: Boolean(body.isBreaking),
    });

  const article = await prisma.article.create({
    data: {
      slug,
      title,
      subtitle: body.subtitle ? String(body.subtitle) : null,
      summary,
      content,
      whatsappPost,
      category,
      dateline,
      tags: String(body.tags || ""),
      people: String(body.people || ""),
      locations: String(body.locations || ""),
      status,
      isFeatured: Boolean(body.isFeatured),
      isBreaking: Boolean(body.isBreaking),
      publishedAt: status === "PUBLISHED" ? new Date() : null,
    },
  });

  return NextResponse.json({ article }, { status: 201 });
}
