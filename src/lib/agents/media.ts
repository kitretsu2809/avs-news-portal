import fs from "fs/promises";
import path from "path";
import zlib from "zlib";
import { GoogleGenAI } from "@google/genai";
import { ResearchSourceItem } from "./types";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "articles");

async function ensureUploadDir() {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length > maxChars) {
      if (current) lines.push(current.trim());
      current = w;
      if (lines.length >= maxLines) break;
    } else {
      current = (current + " " + w).trim();
    }
  }
  if (current && lines.length < maxLines) lines.push(current.trim());
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = lines[maxLines - 1].replace(/\s+\S*$/, "") + "...";
  }
  return lines;
}

// Pure-Node PNG generator (CRC32 + zlib) so Telegram sendPhoto always has a valid raster PNG fallback
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createEditorialFallbackPngBuffer(category: string): Buffer {
  const width = 800;
  const height = 450;
  const raw = Buffer.alloc((width * 3 + 1) * height);

  // Choose accent hue based on category
  const catLower = category.toLowerCase();
  const accent =
    catLower.includes("business")
      ? [18, 92, 68]
      : catLower.includes("sci") || catLower.includes("tech")
        ? [25, 75, 135]
        : catLower.includes("world")
          ? [30, 58, 95]
          : [165, 28, 36]; // The Hindu signature crimson

  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 3 + 1);
    raw[rowStart] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const idx = rowStart + 1 + x * 3;
      // Top crimson/accent masthead stripe
      if (y < 14 || (y >= 436 && y < 450)) {
        raw[idx] = accent[0];
        raw[idx + 1] = accent[1];
        raw[idx + 2] = accent[2];
      } else if (y >= 54 && y <= 57 && x >= 48 && x <= 752) {
        // Editorial thin double rule
        raw[idx] = 200;
        raw[idx + 1] = 185;
        raw[idx + 2] = 160;
      } else if (y >= 380 && y <= 382 && x >= 48 && x <= 752) {
        raw[idx] = accent[0];
        raw[idx + 1] = accent[1];
        raw[idx + 2] = accent[2];
      } else if (x >= 48 && x <= 210 && y >= 85 && y <= 112) {
        // Category pill block
        raw[idx] = accent[0];
        raw[idx + 1] = accent[1];
        raw[idx + 2] = accent[2];
      } else if (
        // Broadsheet graphic column lines
        (y >= 145 && y <= 165 && x >= 48 && x <= 680) ||
        (y >= 182 && y <= 202 && x >= 48 && x <= 600) ||
        (y >= 219 && y <= 239 && x >= 48 && x <= 510)
      ) {
        raw[idx] = 240;
        raw[idx + 1] = 236;
        raw[idx + 2] = 228;
      } else if (
        (y >= 275 && y <= 283 && x >= 48 && x <= 700) ||
        (y >= 298 && y <= 306 && x >= 48 && x <= 650) ||
        (y >= 321 && y <= 329 && x >= 48 && x <= 560)
      ) {
        raw[idx] = 160;
        raw[idx + 1] = 168;
        raw[idx + 2] = 180;
      } else {
        // Deep broadsheet charcoal-navy gradient
        const grad = Math.floor((y / height) * 16);
        raw[idx] = 19 + grad;
        raw[idx + 1] = 26 + grad;
        raw[idx + 2] = 38 + grad;
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", compressed),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function buildEditorialSvg(title: string, category: string, dateline: string, siteName: string): string {
  const lines = wrapText(title, 34, 4);
  const textEls = lines
    .map(
      (line, idx) =>
        `<text x="64" y="${215 + idx * 54}" fill="#FAF8F5" font-family="Georgia, 'Times New Roman', serif" font-size="42" font-weight="700">${escapeXml(line)}</text>`
    )
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111827"/>
      <stop offset="60%" stop-color="#162133"/>
      <stop offset="100%" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <rect x="0" y="0" width="1200" height="14" fill="#B91C1C"/>
  <rect x="0" y="661" width="1200" height="14" fill="#B91C1C"/>
  <line x1="64" y1="84" x2="1136" y2="84" stroke="#334155" stroke-width="2"/>
  <text x="64" y="62" fill="#CBD5E1" font-family="Georgia, serif" font-size="22" letter-spacing="4" font-weight="700">${escapeXml(siteName.toUpperCase())}</text>
  <text x="1136" y="62" text-anchor="end" fill="#94A3B8" font-family="Arial, sans-serif" font-size="16" letter-spacing="2">${escapeXml(dateline.toUpperCase())} • NEWS DESK</text>
  <rect x="64" y="116" width="210" height="38" rx="2" fill="#B91C1C"/>
  <text x="169" y="141" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="17" font-weight="700" letter-spacing="2">${escapeXml(category.toUpperCase())}</text>
  ${textEls}
  <line x1="64" y1="540" x2="1136" y2="540" stroke="#334155" stroke-width="1.5"/>
  <text x="64" y="588" fill="#94A3B8" font-family="Arial, sans-serif" font-size="20">News Bureau Report • National &amp; Global Coverage</text>
</svg>`;
}

export async function generateArticleMedia(options: {
  slug: string;
  title: string;
  category: string;
  dateline: string;
  siteName: string;
  imagePrompt: string;
  geminiApiKey?: string;
  imageModel?: string;
  onLog?: (msg: string) => void;
}): Promise<{ imageUrl: string; telegramPhotoPath: string; generatedByAi: boolean }> {
  await ensureUploadDir();
  const pngFilename = `${options.slug}.png`;
  const pngFullPath = path.join(UPLOAD_DIR, pngFilename);

  const selectedModel = (options.imageModel || "").trim();

  if (options.geminiApiKey && selectedModel !== "built-in-editorial-card") {
    const ai = new GoogleGenAI({ apiKey: options.geminiApiKey });

    // Attempt 1: Legacy Imagen only if explicitly chosen
    if (selectedModel.startsWith("imagen-")) {
      try {
        options.onLog?.(`Generating editorial image via ${selectedModel}...`);
        const imgRes = await ai.models.generateImages({
          model: selectedModel,
          prompt: `${options.imagePrompt}. Editorial photojournalism style suitable for a broadsheet newspaper, natural lighting, high resolution, zero text or watermarks.`,
          config: {
            numberOfImages: 1,
            aspectRatio: "16:9",
            outputMimeType: "image/png",
          },
        });
        const b64 = imgRes.generatedImages?.[0]?.image?.imageBytes;
        if (b64) {
          await fs.writeFile(pngFullPath, Buffer.from(b64, "base64"));
          return {
            imageUrl: `/uploads/articles/${pngFilename}`,
            telegramPhotoPath: pngFullPath,
            generatedByAi: true,
          };
        }
      } catch (err) {
        options.onLog?.(
          `Imagen model skipped (${err instanceof Error ? err.message : "unavailable"}), trying Gemini native image generation...`
        );
      }
    }

    // Attempt 2: Gemini native image models (configured model first, then known fallbacks)
    const candidateImageModels = Array.from(
      new Set(
        [
          selectedModel && !selectedModel.startsWith("imagen-") ? selectedModel : "",
          "gemini-3.1-flash-image-preview",
          "gemini-2.5-flash-image",
          "gemini-2.0-flash-exp-image-generation",
        ].filter(Boolean)
      )
    );

    for (const modelName of candidateImageModels) {
      try {
        options.onLog?.(`Trying Gemini native image model: ${modelName}...`);
        const res = await ai.models.generateContent({
          model: modelName,
          contents: `Create a high-resolution 16:9 editorial photojournalism image with NO text for this news headline: "${options.title}". Scene description: ${options.imagePrompt}`,
          config: {
            responseModalities: ["IMAGE"],
          },
        });
        const parts = res.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (p.inlineData?.data) {
            await fs.writeFile(pngFullPath, Buffer.from(p.inlineData.data, "base64"));
            return {
              imageUrl: `/uploads/articles/${pngFilename}`,
              telegramPhotoPath: pngFullPath,
              generatedByAi: true,
            };
          }
        }
      } catch {
        // Continue to next model or fallback
      }
    }
  }

  // Fallback: crisp broadsheet SVG for web + guaranteed valid raster PNG for Telegram sendPhoto
  options.onLog?.("Generating editorial broadsheet SVG cover + Telegram raster card.");
  const svgFilename = `${options.slug}.svg`;
  const svgFullPath = path.join(UPLOAD_DIR, svgFilename);
  const svgContent = buildEditorialSvg(
    options.title,
    options.category,
    options.dateline,
    options.siteName
  );
  await fs.writeFile(svgFullPath, svgContent, "utf-8");

  const tgPngFilename = `${options.slug}-tg.png`;
  const tgPngPath = path.join(UPLOAD_DIR, tgPngFilename);
  await fs.writeFile(tgPngPath, createEditorialFallbackPngBuffer(options.category));

  return {
    imageUrl: `/uploads/articles/${svgFilename}`,
    telegramPhotoPath: tgPngPath,
    generatedByAi: false,
  };
}

function extractYouTubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m?.[1] ?? null;
}

async function downloadRemoteImageToLocal(
  remoteUrl: string,
  slug: string
): Promise<{ publicUrl: string; localPath: string } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(remoteUrl, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
        Accept: "image/*,*/*",
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;

    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (!ct.startsWith("image/") || ct.includes("svg")) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength < 2500) return null; // skip 1x1 pixels / tiny icons

    const ext = ct.includes("png") ? "png" : ct.includes("webp") ? "webp" : "jpg";
    const filename = `${slug}.${ext}`;
    const fullPath = path.join(UPLOAD_DIR, filename);
    await fs.writeFile(fullPath, Buffer.from(arrayBuf));
    return {
      publicUrl: `/uploads/articles/${filename}`,
      localPath: fullPath,
    };
  } catch {
    return null;
  }
}

export async function resolveArticleMedia(options: {
  slug: string;
  title: string;
  category: string;
  dateline: string;
  siteName: string;
  imagePrompt: string;
  sources: ResearchSourceItem[];
  geminiApiKey?: string;
  imageModel?: string;
  onLog?: (msg: string) => void;
}): Promise<{
  imageUrl: string;
  videoUrl: string | null;
  mediaType: "video" | "image";
  telegramPhotoPath: string;
  sourceAttribution?: string;
}> {
  await ensureUploadDir();

  // Priority 1: Existing Video from matched news sites
  const videoSource = options.sources.find((s) => Boolean(s.videoUrl));
  if (videoSource?.videoUrl) {
    options.onLog?.(`Found existing video from ${videoSource.source}: ${videoSource.videoUrl}`);
    const ytId = extractYouTubeId(videoSource.videoUrl);
    const posterCandidates = [
      ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "",
      videoSource.imageUrl || "",
      ...options.sources.map((s) => s.imageUrl || ""),
    ].filter(Boolean);

    let savedPoster: { publicUrl: string; localPath: string } | null = null;
    for (const poster of posterCandidates) {
      savedPoster = await downloadRemoteImageToLocal(poster, `${options.slug}-poster`);
      if (savedPoster) break;
    }

    if (!savedPoster) {
      const tgPngPath = path.join(UPLOAD_DIR, `${options.slug}-tg.png`);
      await fs.writeFile(tgPngPath, createEditorialFallbackPngBuffer(options.category));
      const svgFilename = `${options.slug}.svg`;
      await fs.writeFile(
        path.join(UPLOAD_DIR, svgFilename),
        buildEditorialSvg(options.title, options.category, options.dateline, options.siteName),
        "utf-8"
      );
      return {
        imageUrl: `/uploads/articles/${svgFilename}`,
        videoUrl: videoSource.videoUrl,
        mediaType: "video",
        telegramPhotoPath: tgPngPath,
        sourceAttribution: `Video via ${videoSource.source}`,
      };
    }

    return {
      imageUrl: savedPoster.publicUrl,
      videoUrl: videoSource.videoUrl,
      mediaType: "video",
      telegramPhotoPath: savedPoster.localPath,
      sourceAttribution: `Video via ${videoSource.source}`,
    };
  }

  // Priority 2: Existing Image from matched news sites
  for (const src of options.sources) {
    if (!src.imageUrl) continue;
    const downloaded = await downloadRemoteImageToLocal(src.imageUrl, options.slug);
    if (downloaded) {
      options.onLog?.(`Using existing editorial image from ${src.source}.`);
      let telegramPhotoPath = downloaded.localPath;
      // Telegram sendPhoto prefers jpg/png over webp; if webp, try finding a jpg/png source or use fallback png for Telegram
      if (telegramPhotoPath.endsWith(".webp")) {
        let rasterFound: string | null = null;
        for (const alt of options.sources) {
          if (!alt.imageUrl || alt.imageUrl === src.imageUrl) continue;
          const altDl = await downloadRemoteImageToLocal(alt.imageUrl, `${options.slug}-tg-alt`);
          if (altDl && !altDl.localPath.endsWith(".webp")) {
            rasterFound = altDl.localPath;
            break;
          }
        }
        if (rasterFound) {
          telegramPhotoPath = rasterFound;
        } else {
          const tgPngPath = path.join(UPLOAD_DIR, `${options.slug}-tg.png`);
          await fs.writeFile(tgPngPath, createEditorialFallbackPngBuffer(options.category));
          telegramPhotoPath = tgPngPath;
        }
      }
      return {
        imageUrl: downloaded.publicUrl,
        videoUrl: null,
        mediaType: "image",
        telegramPhotoPath,
        sourceAttribution: `Visual via ${src.source}`,
      };
    }
  }

  // Priority 3: Fallback to generated broadsheet card (or Gemini image if configured)
  const fallback = await generateArticleMedia(options);
  return {
    imageUrl: fallback.imageUrl,
    videoUrl: null,
    mediaType: "image",
    telegramPhotoPath: fallback.telegramPhotoPath,
  };
}
