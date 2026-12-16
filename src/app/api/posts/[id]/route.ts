import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FoodCategory } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updatePostSchema = z.object({
  thoughts: z.string().max(1000).optional().nullable(),
  specialty: z.string().max(280).optional().nullable(),
  dishDescription: z.string().max(500).optional().nullable(),
  priceInr: z.number().int().min(1).max(100000).optional().nullable(),
  foodCategory: z.nativeEnum(FoodCategory).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await auth();
  const userId = session?.user?.id;

  const post = await prisma.post.findFirst({
    where: { id, deletedAt: null, moderationStatus: "APPROVED" },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          image: true,
          profile: {
            select: { username: true, displayName: true, avatarUrl: true },
          },
        },
      },
      foodSpot: true,
      dish: true,
      media: { orderBy: { sortOrder: "asc" } },
      tags: { include: { tag: true } },
      ...(userId
        ? {
            kraves: { where: { userId }, select: { id: true } },
            savedItems: { where: { userId }, select: { id: true } },
          }
        : {}),
    },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  return NextResponse.json({
    post: {
      ...post,
      viewerHasKraved:
        "kraves" in post && Array.isArray(post.kraves)
          ? post.kraves.length > 0
          : false,
      viewerHasSaved:
        "savedItems" in post && Array.isArray(post.savedItems)
          ? post.savedItems.length > 0
          : false,
    },
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post || post.deletedAt) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  if (post.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = updatePostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload" },
      { status: 400 }
    );
  }

  const updated = await prisma.post.update({
    where: { id },
    data: {
      ...(parsed.data.thoughts !== undefined
        ? { thoughts: parsed.data.thoughts?.trim() || null }
        : {}),
      ...(parsed.data.specialty !== undefined
        ? { specialty: parsed.data.specialty?.trim() || null }
        : {}),
      ...(parsed.data.dishDescription !== undefined
        ? { dishDescription: parsed.data.dishDescription?.trim() || null }
        : {}),
      ...(parsed.data.priceInr !== undefined
        ? { priceInr: parsed.data.priceInr }
        : {}),
      ...(parsed.data.foodCategory !== undefined
        ? { foodCategory: parsed.data.foodCategory }
        : {}),
    },
  });

  return NextResponse.json({ post: updated });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const post = await prisma.post.findUnique({ where: { id } });
  if (!post || post.deletedAt) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }
  if (
    post.authorId !== session.user.id &&
    session.user.role !== "ADMIN" &&
    session.user.role !== "MODERATOR"
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.post.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    await tx.dish.update({
      where: { id: post.dishId },
      data: { postCount: { decrement: 1 } },
    });
  });

  return NextResponse.json({ ok: true });
}
