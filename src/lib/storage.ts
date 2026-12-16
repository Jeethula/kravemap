import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { isR2Configured, serverEnv } from "@/lib/env";

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
]);

export const ALLOWED_AUDIO_TYPES = new Set([
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/mpeg",
]);

function getR2Client() {
  if (!isR2Configured) return null;
  return new S3Client({
    region: "auto",
    endpoint: `https://${serverEnv.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: serverEnv.R2_ACCESS_KEY_ID!,
      secretAccessKey: serverEnv.R2_SECRET_ACCESS_KEY!,
    },
  });
}

export function validateUploadSpec(params: {
  kind: "IMAGE" | "VIDEO" | "AUDIO";
  mimeType: string;
  sizeBytes: number;
}): { ok: true } | { ok: false; error: string } {
  const { kind, mimeType, sizeBytes } = params;
  if (sizeBytes <= 0) {
    return { ok: false, error: "File cannot be empty." };
  }
  if (kind === "IMAGE") {
    if (!ALLOWED_IMAGE_TYPES.has(mimeType)) {
      return {
        ok: false,
        error: "Unsupported image format. Use JPEG, PNG, WebP, or AVIF.",
      };
    }
    if (sizeBytes > serverEnv.MAX_IMAGE_BYTES) {
      return {
        ok: false,
        error: `Image exceeds ${Math.round(serverEnv.MAX_IMAGE_BYTES / (1024 * 1024))} MB limit.`,
      };
    }
  } else if (kind === "VIDEO") {
    if (!ALLOWED_VIDEO_TYPES.has(mimeType)) {
      return {
        ok: false,
        error: "Unsupported video format. Please upload MP4 or WebM.",
      };
    }
    if (sizeBytes > serverEnv.MAX_VIDEO_BYTES) {
      return {
        ok: false,
        error: `Video exceeds ${Math.round(serverEnv.MAX_VIDEO_BYTES / (1024 * 1024))} MB limit.`,
      };
    }
  } else if (kind === "AUDIO") {
    if (!ALLOWED_AUDIO_TYPES.has(mimeType)) {
      return {
        ok: false,
        error: "Unsupported audio format. Use WebM, MP4, OGG, or MP3.",
      };
    }
    if (sizeBytes > serverEnv.MAX_AUDIO_BYTES) {
      return {
        ok: false,
        error: `Voice note exceeds ${Math.round(serverEnv.MAX_AUDIO_BYTES / (1024 * 1024))} MB limit.`,
      };
    }
  }
  return { ok: true };
}

/**
 * Verify magic-byte file signature for uploaded buffers.
 */
export function verifyMagicBytes(buffer: Uint8Array, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer[0] === 0x52 &&
      buffer[1] === 0x49 &&
      buffer[2] === 0x46 &&
      buffer[3] === 0x46 &&
      buffer[8] === 0x57 &&
      buffer[9] === 0x45 &&
      buffer[10] === 0x42 &&
      buffer[11] === 0x50
    );
  }
  // Allow MP4/WebM/AVIF/Audio containers when ftyp / EBML / Ogg / ID3 headers match
  if (mimeType === "video/webm" || mimeType === "audio/webm") {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }
  if (
    mimeType === "video/mp4" ||
    mimeType === "audio/mp4" ||
    mimeType === "image/avif"
  ) {
    return (
      buffer[4] === 0x66 &&
      buffer[5] === 0x74 &&
      buffer[6] === 0x79 &&
      buffer[7] === 0x70
    );
  }
  return true;
}

export async function createPresignedUpload(params: {
  userId: string;
  kind: "IMAGE" | "VIDEO" | "AUDIO";
  mimeType: string;
  sizeBytes: number;
  ext: string;
}) {
  const safeExt = params.ext.replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin";
  const objectKey = `uploads/${params.userId}/${Date.now()}-${crypto.randomUUID()}.${safeExt}`;

  const r2 = getR2Client();
  if (r2) {
    const command = new PutObjectCommand({
      Bucket: serverEnv.R2_BUCKET_NAME,
      Key: objectKey,
      ContentType: params.mimeType,
      ContentLength: params.sizeBytes,
    });
    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });
    const publicUrl = serverEnv.R2_PUBLIC_URL
      ? `${serverEnv.R2_PUBLIC_URL.replace(/\/$/, "")}/${objectKey}`
      : `/api/media/${objectKey}`;
    return {
      mode: "r2" as const,
      objectKey,
      uploadUrl,
      publicUrl,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    };
  }

  // Local development fallback when R2 credentials are not set
  const flatKey = objectKey.replace(/\//g, "__");
  return {
    mode: "local" as const,
    objectKey,
    uploadUrl: `/api/uploads/local/${encodeURIComponent(flatKey)}`,
    publicUrl: `/uploads/local/${flatKey}`,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  };
}

export async function deleteStoredObject(objectKey: string) {
  const r2 = getR2Client();
  if (r2) {
    await r2.send(
      new DeleteObjectCommand({
        Bucket: serverEnv.R2_BUCKET_NAME,
        Key: objectKey,
      })
    );
    return;
  }
  const flatKey = objectKey.replace(/\//g, "__");
  const filePath = path.join(process.cwd(), "public", "uploads", "local", flatKey);
  await fs.unlink(filePath).catch(() => {});
}
