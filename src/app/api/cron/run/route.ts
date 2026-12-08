import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { runParameterById } from "@/lib/agents/orchestrator";
import { isAdminAuthenticated } from "@/lib/security";
import { ensureSeeded } from "@/lib/seed";

function timingSafeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function handleCron(req: NextRequest) {
  await ensureSeeded();
  const secret = (process.env.CRON_SECRET || "").trim();
  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  const isAdmin = await isAdminAuthenticated();
  const hasValidCronSecret = Boolean(secret && bearerToken && timingSafeMatch(bearerToken, secret));

  if (!hasValidCronSecret && !isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!secret && process.env.NODE_ENV === "production" && !isAdmin) {
    return NextResponse.json(
      { error: "CRON_SECRET must be set in production." },
      { status: 503 }
    );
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
