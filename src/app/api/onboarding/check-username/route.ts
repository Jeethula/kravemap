import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await auth();
  const username = req.nextUrl.searchParams.get("username")?.trim().toLowerCase() || "";

  if (username.length < 3 || !/^[a-z0-9_]+$/.test(username)) {
    return NextResponse.json({ available: false, valid: false });
  }

  const existing = await prisma.userProfile.findUnique({
    where: { username },
    select: { userId: true },
  });

  const available = !existing || existing.userId === session?.user?.id;
  return NextResponse.json({ available, valid: true });
}
