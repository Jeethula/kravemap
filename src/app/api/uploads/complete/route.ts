import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const completeSchema = z.object({
  uploadId: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = completeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid uploadId" }, { status: 400 });
  }

  const upload = await prisma.mediaUpload.findUnique({
    where: { id: parsed.data.uploadId },
  });
  if (!upload || upload.userId !== session.user.id) {
    return NextResponse.json({ error: "Upload not found" }, { status: 404 });
  }

  const updated = await prisma.mediaUpload.update({
    where: { id: upload.id },
    data: { status: "COMPLETED" },
  });

  return NextResponse.json({ upload: updated });
}
