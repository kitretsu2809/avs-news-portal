import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const runs = await prisma.agentRun.findMany({
    orderBy: { startedAt: "desc" },
    take: 25,
    include: {
      parameter: { select: { id: true, name: true } },
      articles: { select: { id: true, title: true, slug: true, status: true } },
    },
  });
  return NextResponse.json({ runs });
}
