import { NextRequest, NextResponse } from "next/server";
import { getRuntimeConfig } from "@/lib/settings";

interface GoogleModelInfo {
  name: string;
  displayName?: string;
  description?: string;
  supportedGenerationMethods?: string[];
}

const EXCLUDED_TEXT_PATTERNS = [
  "tts",
  "embedding",
  "aqa",
  "robotics",
  "native-audio",
  "veo",
  "lyria",
  "bison",
  "gecko",
  "computer-use",
  "deep-research",
];

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const config = await getRuntimeConfig();

  const apiKey =
    typeof body.geminiApiKey === "string" &&
    body.geminiApiKey.trim() &&
    !body.geminiApiKey.includes("••••")
      ? body.geminiApiKey.trim()
      : config.geminiApiKey;

  if (!apiKey) {
    return NextResponse.json(
      { ok: false, error: "Enter your Gemini API Key first to fetch models from Google AI Studio." },
      { status: 400 }
    );
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=100&key=${encodeURIComponent(apiKey)}`
    );
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: data.error?.message || "Failed to fetch models from Google API" },
        { status: 400 }
      );
    }

    const rawModels: GoogleModelInfo[] = Array.isArray(data.models) ? data.models : [];
    const usable = rawModels
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => {
        const id = m.name.replace(/^models\//, "");
        const lower = `${id} ${m.description || ""}`.toLowerCase();
        const isImage =
          (lower.includes("image") || lower.includes("imagen")) &&
          !lower.includes("tts");
        const isExcludedText = EXCLUDED_TEXT_PATTERNS.some((pat) => id.toLowerCase().includes(pat));
        return {
          id,
          displayName: m.displayName || id,
          isImage,
          isExcludedText,
          isFlashOrLite: id.toLowerCase().includes("flash") || id.toLowerCase().includes("lite"),
        };
      });

    const textModels = usable
      .filter((m) => !m.isImage && !m.isExcludedText)
      .sort((a, b) => Number(b.isFlashOrLite) - Number(a.isFlashOrLite));

    const imageModels = [
      {
        id: "built-in-editorial-card",
        displayName: "Built-in Broadsheet Cover (100% Free Local SVG + PNG)",
        isImage: true,
        isFlashOrLite: true,
      },
      ...usable.filter((m) => m.isImage),
    ];

    return NextResponse.json({
      ok: true,
      textModels,
      imageModels,
      total: textModels.length + imageModels.length,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "Network error" },
      { status: 500 }
    );
  }
}
