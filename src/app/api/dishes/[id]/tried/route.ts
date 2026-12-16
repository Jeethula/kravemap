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

  const { id: dishId } = await params;
  const existing = await prisma.triedDish.findUnique({
    where: { userId_dishId: { userId: session.user.id, dishId } },
  });

  if (existing) {
    await prisma.triedDish.delete({ where: { id: existing.id } });
    return NextResponse.json({ tried: false });
  }

  await prisma.triedDish.create({
    data: { userId: session.user.id, dishId },
  });
  return NextResponse.json({ tried: true });
}
