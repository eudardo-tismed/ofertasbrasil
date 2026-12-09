import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export interface UploadedMediaResult {
  filename: string;
  key: string | null;
  path: string;
  url: string;
  mime: string;
  storage: "s3" | "local";
}

function isS3Configured(): boolean {
  return Boolean(
    process.env.AWS_S3_BUCKET?.trim() &&
      process.env.AWS_ACCESS_KEY_ID?.trim() &&
      process.env.AWS_SECRET_ACCESS_KEY?.trim()
  );
}

let s3ClientInstance: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: process.env.AWS_REGION || "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!.trim(),
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!.trim(),
      },
    });
  }
  return s3ClientInstance;
}

function buildS3PublicUrl(bucket: string, region: string, key: string): string {
  const customBase = process.env.AWS_S3_PUBLIC_URL?.trim();
  if (customBase) {
    return `${customBase.replace(/\/$/, "")}/${key}`;
  }
  return `https://${bucket}.s3.${region}.amazonaws.com/${key}`;
}

export async function uploadMediaBuffer(params: {
  buffer: Buffer;
  contentType: string;
  extension: string;
  origin: string;
}): Promise<UploadedMediaResult> {
  const { buffer, contentType, extension, origin } = params;
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${extension}`;

  if (isS3Configured()) {
    const bucket = process.env.AWS_S3_BUCKET!.trim();
    const region = process.env.AWS_REGION?.trim() || "us-east-1";
    const key = `offers/${year}/${month}/${filename}`;

    const client = getS3Client();
    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    const publicUrl = buildS3PublicUrl(bucket, region, key);
    return {
      filename,
      key,
      path: publicUrl,
      url: publicUrl,
      mime: contentType,
      storage: "s3",
    };
  }

  // Fallback local se credenciais AWS S3 ainda não estiverem configuradas no .env.local
  const uploadsDir = path.join(process.cwd(), "uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
  fs.writeFileSync(path.join(uploadsDir, filename), buffer);
  const relPath = `/api/uploads/${filename}`;
  return {
    filename,
    key: null,
    path: relPath,
    url: `${origin}${relPath}`,
    mime: contentType,
    storage: "local",
  };
}
