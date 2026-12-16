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
    return NextResponse.json(
      { error: "You cannot follow yourself" },
      { status: 400 }
    );
  }

  const existing = await prisma.follow.findUnique({
    where: {
      followerId_followingId: {
        followerId: session.user.id,
        followingId: target.userId,
      },
    },
  });

  if (existing) {
    await prisma.follow.delete({ where: { id: existing.id } });
    return NextResponse.json({ following: false });
  }

  await prisma.$transaction([
    prisma.follow.create({
      data: {
        followerId: session.user.id,
        followingId: target.userId,
      },
    }),
    prisma.notification.create({
      data: {
        recipientId: target.userId,
        actorId: session.user.id,
        type: "FOLLOW",
        entityType: "USER",
        entityId: session.user.id,
        groupKey: `follow:${target.userId}`,
        message: `${session.user.name || "Someone"} started following your food discoveries`,
      },
    }),
  ]);

  return NextResponse.json({ following: true });
}
