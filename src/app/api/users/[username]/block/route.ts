import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { username } = await params;
  const target = await prisma.userProfile.findUnique({
    where: { username },
    select: { userId: true },
  });
  if (!target) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }
  if (target.userId === session.user.id) {
    return NextResponse.json({ error: "Cannot block yourself" }, { status: 400 });
  }

  const existing = await prisma.userBlock.findUnique({
    where: {
      blockerId_blockedId: {
        blockerId: session.user.id,
        blockedId: target.userId,
      },
    },
  });

  if (existing) {
    await prisma.userBlock.delete({ where: { id: existing.id } });
    return NextResponse.json({ blocked: false });
  }

  await prisma.$transaction([
    prisma.userBlock.create({
      data: { blockerId: session.user.id, blockedId: target.userId },
    }),
    prisma.follow.deleteMany({
      where: {
        OR: [
          { followerId: session.user.id, followingId: target.userId },
          { followerId: target.userId, followingId: session.user.id },
        ],
      },
    }),
  ]);

  return NextResponse.json({ blocked: true });
}
