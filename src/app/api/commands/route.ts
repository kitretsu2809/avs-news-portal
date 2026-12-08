import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleDashboardCommand } from "@/lib/agents/orchestrator";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const commands = await prisma.commandLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 30,
    include: {
      run: {
        select: {
          id: true,
          status: true,
          currentStep: true,
          articlesCreated: true,
          logs: true,
        },
      },
    },
  });
  return NextResponse.json({ commands });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const body = await req.json();
  const command = String(body.command || "").trim();
  if (!command) {
    return NextResponse.json({ error: "Command text is required." }, { status: 400 });
  }

  const result = await handleDashboardCommand(command);
  return NextResponse.json(result);
}
