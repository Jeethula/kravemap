import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteStoredObject } from "@/lib/storage";

/**
 * Scheduled maintenance endpoint to clean up abandoned/expired uploads.
 * Requires ADMIN role or CRON_SECRET bearer token.
 */
export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isCron) {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const expired = await prisma.mediaUpload.findMany({
    where: {
      status: { in: ["PENDING", "COMPLETED", "ORPHANED"] },
      expiresAt: { lt: new Date(Date.now() - 60 * 60 * 1000) },
    },
    take: 100,
  });

  let deletedCount = 0;
  for (const item of expired) {
    await deleteStoredObject(item.objectKey);
    await prisma.mediaUpload.update({
      where: { id: item.id },
      data: { status: "DELETED" },
    });
    deletedCount += 1;
  }

  return NextResponse.json({ cleaned: deletedCount });
}
