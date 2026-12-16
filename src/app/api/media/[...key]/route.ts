import { NextRequest, NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { isR2Configured, serverEnv } from "@/lib/env";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> }
) {
  if (!isR2Configured) {
    return NextResponse.json({ error: "R2 not configured" }, { status: 404 });
  }

  const { key } = await params;
  const objectKey = key.join("/");
  if (!objectKey || objectKey.includes("..")) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${serverEnv.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: serverEnv.R2_ACCESS_KEY_ID!,
      secretAccessKey: serverEnv.R2_SECRET_ACCESS_KEY!,
    },
  });

  try {
    const obj = await client.send(
      new GetObjectCommand({
        Bucket: serverEnv.R2_BUCKET_NAME,
        Key: objectKey,
      })
    );
    if (!obj.Body) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const bytes = await obj.Body.transformToByteArray();
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": obj.ContentType || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }
}
