import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";
import { auth } from "@/lib/auth";
import { isR2Configured } from "@/lib/env";
import { verifyMagicBytes } from "@/lib/storage";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  if (isR2Configured) {
    return NextResponse.json(
      { error: "Direct R2 uploads enabled" },
      { status: 400 }
    );
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { key } = await params;
  const decodedKey = decodeURIComponent(key);
  if (
    decodedKey.includes("..") ||
    decodedKey.includes("/") ||
    !decodedKey.startsWith(`uploads__${session.user.id}__`)
  ) {
    return NextResponse.json({ error: "Invalid upload key" }, { status: 403 });
  }

  const arrayBuffer = await req.arrayBuffer();
  const buffer = new Uint8Array(arrayBuffer);
  const contentType = req.headers.get("content-type") || "application/octet-stream";

  if (!verifyMagicBytes(buffer, contentType)) {
    return NextResponse.json(
      { error: "File signature does not match declared media type." },
      { status: 400 }
    );
  }

  try {
    const targetDir = path.join(process.cwd(), "public", "uploads", "local");
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, decodedKey), buffer);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      {
        error:
          "Local disk uploads are not supported in serverless production. Configure R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_URL.",
      },
      { status: 503 }
    );
  }
}
