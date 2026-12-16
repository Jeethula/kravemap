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

  const { id: trailId } = await params;
  const existing = await prisma.savedTrail.findUnique({
    where: { userId_trailId: { userId: session.user.id, trailId } },
  });

  if (existing) {
    await prisma.$transaction([
      prisma.savedTrail.delete({ where: { id: existing.id } }),
      prisma.foodTrail.update({
        where: { id: trailId },
        data: { saveCount: { decrement: 1 } },
      }),
    ]);
    return NextResponse.json({ saved: false });
  }

  await prisma.$transaction([
    prisma.savedTrail.create({
      data: { userId: session.user.id, trailId },
    }),
    prisma.foodTrail.update({
      where: { id: trailId },
      data: { saveCount: { increment: 1 } },
    }),
  ]);

  return NextResponse.json({ saved: true });
}
