import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: postId } = await params;
  const post = await prisma.post.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true, dishId: true, deletedAt: true },
  });
  if (!post || post.deletedAt) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const existing = await prisma.krave.findUnique({
    where: { userId_postId: { userId: session.user.id, postId } },
  });

  const result = await prisma.$transaction(async (tx) => {
    if (existing) {
      await tx.krave.delete({ where: { id: existing.id } });
      const updated = await tx.post.update({
        where: { id: postId },
        data: { kraveCount: { decrement: 1 } },
        select: { kraveCount: true },
      });
      await tx.dish.update({
        where: { id: post.dishId },
        data: { kraveCount: { decrement: 1 } },
      });
      return { kraved: false, kraveCount: Math.max(0, updated.kraveCount) };
    } else {
      await tx.krave.create({
        data: { userId: session.user.id, postId },
      });
      const updated = await tx.post.update({
        where: { id: postId },
        data: { kraveCount: { increment: 1 } },
        select: { kraveCount: true },
      });
      await tx.dish.update({
        where: { id: post.dishId },
        data: { kraveCount: { increment: 1 } },
      });

      if (post.authorId !== session.user.id) {
        await tx.notification.create({
          data: {
            recipientId: post.authorId,
            actorId: session.user.id,
            type: "KRAVE",
            entityType: "POST",
            entityId: postId,
            groupKey: `krave:${postId}`,
            message: `${session.user.name || "Someone"} kraved your dish recommendation`,
          },
        });
      }

      return { kraved: true, kraveCount: updated.kraveCount };
    }
  }, { maxWait: 10000, timeout: 20000 });

  return NextResponse.json(result);
}
