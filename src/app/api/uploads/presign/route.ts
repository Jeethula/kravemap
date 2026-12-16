import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPresignedUpload, validateUploadSpec } from "@/lib/storage";
import { checkRateLimit } from "@/lib/rate-limit";

const presignSchema = z.object({
  kind: z.enum(["IMAGE", "VIDEO", "AUDIO"]),
  mimeType: z.string().min(3).max(100),
  sizeBytes: z.number().int().positive(),
  ext: z.string().min(1).max(10),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`upload:${session.user.id}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit exceeded. Try again shortly." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = presignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid upload request" },
      { status: 400 }
    );
  }

  const check = validateUploadSpec(parsed.data);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  const signed = await createPresignedUpload({
    userId: session.user.id,
    kind: parsed.data.kind,
    mimeType: parsed.data.mimeType,
    sizeBytes: parsed.data.sizeBytes,
    ext: parsed.data.ext,
  });

  const record = await prisma.mediaUpload.create({
    data: {
      userId: session.user.id,
      objectKey: signed.objectKey,
      publicUrl: signed.publicUrl,
      kind: parsed.data.kind,
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      status: "PENDING",
      expiresAt: signed.expiresAt,
    },
  });

  return NextResponse.json({
    uploadId: record.id,
    mode: signed.mode,
    uploadUrl: signed.uploadUrl,
    publicUrl: signed.publicUrl,
    objectKey: signed.objectKey,
  });
}
