import { NextRequest, NextResponse } from "next/server";
import { runParameterById } from "@/lib/agents/orchestrator";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const result = await runParameterById(id, "MANUAL");
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run parameter" },
      { status: 400 }
    );
  }
}
