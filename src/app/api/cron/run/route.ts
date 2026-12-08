import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runParameterById } from "@/lib/agents/orchestrator";
import { ensureSeeded } from "@/lib/seed";

async function handleCron(req: NextRequest) {
  await ensureSeeded();
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const authHeader = req.headers.get("authorization");
    const querySecret = new URL(req.url).searchParams.get("secret");
    if (authHeader !== `Bearer ${secret}` && querySecret !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const activeParameters = await prisma.agentParameter.findMany({
    where: { isActive: true },
  });

  const results = [];
  for (const param of activeParameters) {
    const res = await runParameterById(param.id, "SCHEDULED");
    results.push({
      parameterId: param.id,
      parameterName: param.name,
      runId: res.runId,
      articlesCreated: res.articles.length,
    });
  }

  return NextResponse.json({
    ok: true,
    executedParameters: results.length,
    results,
  });
}

export async function GET(req: NextRequest) {
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}
