import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";

const collectionSchema = z.object({
  name: z.string().min(2).max(80),
  description: z.string().max(280).optional().nullable(),
  isPublic: z.boolean().default(false),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [savedDishes, triedDishes, collections] = await Promise.all([
    prisma.savedDish.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        dish: {
          include: {
            foodSpot: {
              select: { id: true, name: true, slug: true, city: true, locality: true },
            },
          },
        },
        post: {
          include: { media: { take: 1 } },
        },
      },
    }),
    prisma.triedDish.findMany({
      where: { userId: session.user.id },
      select: { dishId: true },
    }),
    prisma.savedCollection.findMany({
      where: { userId: session.user.id },
      include: {
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return NextResponse.json({
    savedDishes,
    triedDishIds: triedDishes.map((t) => t.dishId),
    collections,
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = collectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid collection" },
      { status: 400 }
    );
  }

  const baseSlug = slugify(parsed.data.name) || "list";
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;

  const collection = await prisma.savedCollection.create({
    data: {
      userId: session.user.id,
      name: parsed.data.name.trim(),
      slug,
      description: parsed.data.description?.trim() || null,
      isPublic: parsed.data.isPublic,
    },
  });

  return NextResponse.json({ collection }, { status: 201 });
}
