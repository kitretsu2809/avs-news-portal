import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const run = await prisma.agentRun.findUnique({
    where: { id },
    include: {
      articles: {
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          category: true,
          telegramSentAt: true,
        },
      },
    },
  });
  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }
  return NextResponse.json({ run });
}
