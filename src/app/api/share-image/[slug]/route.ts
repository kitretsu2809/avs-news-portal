import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated, safeExternalFetch } from "@/lib/security";
import { resolveShareImageUrl } from "@/lib/share";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "articles");

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const article = await prisma.article.findUnique({
    where: { slug },
    select: { slug: true, status: true, imageUrl: true },
  });

  if (!article) {
    return NextResponse.json({ error: "Article not found" }, { status: 404 });
  }

  if (article.status !== "PUBLISHED" && !(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = (article.imageUrl || "").trim();
  if (!raw) {
    return NextResponse.json({ error: "No article image available" }, { status: 404 });
  }

  const rasterRaw = raw.replace(/\.svg(\?.*)?$/i, "-tg.png$1");
  if (rasterRaw.startsWith("/uploads/articles/")) {
    const filename = path.basename(rasterRaw.split("?")[0]);
    const localPath = path.join(UPLOAD_DIR, filename);
    try {
      const buf = await fs.readFile(localPath);
      const ext = path.extname(filename).toLowerCase();
      const ct =
        ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          "Content-Type": ct,
          "Cache-Control": "public, max-age=3600",
        },
      });
    } catch {
      return NextResponse.json({ error: "Image file not found" }, { status: 404 });
    }
  }

  const resolvedUrl = resolveShareImageUrl(raw);
  if (!resolvedUrl) {
    return NextResponse.json({ error: "Invalid image URL" }, { status: 404 });
  }

  try {
    const { response, buffer } = await safeExternalFetch(resolvedUrl, {
      timeoutMs: 8000,
      maxBytes: 5 * 1024 * 1024,
      headers: { Accept: "image/*" },
    });

    if (!response.ok) {
      return NextResponse.json({ error: "Upstream image unavailable" }, { status: 502 });
    }

    const ct = (response.headers.get("content-type") || "image/jpeg").toLowerCase();
    if (!ct.startsWith("image/") || ct.includes("svg")) {
      return NextResponse.json({ error: "Unsupported image format" }, { status: 415 });
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": ct.split(";")[0],
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to fetch article image" }, { status: 502 });
  }
}
