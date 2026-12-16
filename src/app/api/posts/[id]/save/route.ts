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
    select: { id: true, dishId: true, deletedAt: true },
  });
  if (!post || post.deletedAt) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const existing = await prisma.savedDish.findUnique({
    where: { userId_dishId: { userId: session.user.id, dishId: post.dishId } },
  });

  if (existing) {
    await prisma.$transaction([
      prisma.savedDish.delete({ where: { id: existing.id } }),
      prisma.post.update({
        where: { id: postId },
        data: { saveCount: { decrement: 1 } },
      }),
    ]);
    return NextResponse.json({ saved: false });
  }

  await prisma.$transaction([
    prisma.savedDish.create({
      data: {
        userId: session.user.id,
        dishId: post.dishId,
        postId: post.id,
      },
    }),
    prisma.post.update({
      where: { id: postId },
      data: { saveCount: { increment: 1 } },
    }),
  ]);

  return NextResponse.json({ saved: true });
}
