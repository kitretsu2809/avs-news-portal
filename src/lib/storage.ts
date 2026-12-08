import fs from "fs/promises";
import path from "path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "articles");

let cachedClient: S3Client | null = null;

function getS3Config(): { bucket: string; region: string } | null {
  const bucket = (process.env.S3_MEDIA_BUCKET || "").trim();
  if (!bucket) return null;
  const region = (process.env.S3_MEDIA_REGION || process.env.AWS_REGION || "ap-southeast-2").trim();
  return { bucket, region };
}

function getS3Client(region: string): S3Client {
  if (!cachedClient) {
    cachedClient = new S3Client({
      region,
      maxAttempts: 3,
    });
  }
  return cachedClient;
}

export async function storeMediaObject(options: {
  filename: string;
  body: Buffer | string;
  contentType: string;
}): Promise<{ publicUrl: string; localPath?: string }> {
  const buf = typeof options.body === "string" ? Buffer.from(options.body, "utf-8") : options.body;
  const s3Cfg = getS3Config();

  if (s3Cfg) {
    const key = `articles/${options.filename}`;
    const client = getS3Client(s3Cfg.region);
    await client.send(
      new PutObjectCommand({
        Bucket: s3Cfg.bucket,
        Key: key,
        Body: buf,
        ContentType: options.contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );
    return {
      publicUrl: `https://${s3Cfg.bucket}.s3.${s3Cfg.region}.amazonaws.com/${key}`,
    };
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const fullPath = path.join(UPLOAD_DIR, options.filename);
  await fs.writeFile(fullPath, buf);
  return {
    publicUrl: `/uploads/articles/${options.filename}`,
    localPath: fullPath,
  };
}
