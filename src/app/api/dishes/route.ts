import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FoodCategory } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { normalizeName } from "@/lib/utils";

const createDishSchema = z.object({
  foodSpotId: z.string().min(1),
  name: z.string().min(2, "Dish name is required").max(120),
  foodCategory: z.nativeEnum(FoodCategory).default(FoodCategory.UNKNOWN),
  description: z.string().max(400).optional().nullable(),
  priceInr: z.number().int().min(1).max(100000).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const foodSpotId = req.nextUrl.searchParams.get("foodSpotId");
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const norm = normalizeName(q);

  const dishes = await prisma.dish.findMany({
    where: {
      moderationStatus: "APPROVED",
      mergedIntoId: null,
      ...(foodSpotId ? { foodSpotId } : {}),
      ...(norm ? { normalizedName: { contains: norm } } : {}),
    },
    include: {
      foodSpot: {
        select: { id: true, name: true, slug: true, city: true, locality: true },
      },
    },
    orderBy: [{ kraveCount: "desc" }, { postCount: "desc" }],
    take: 25,
  });

  return NextResponse.json({ dishes });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createDishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid dish data" },
      { status: 400 }
    );
  }

  const { foodSpotId, name, foodCategory, description, priceInr } = parsed.data;
  const norm = normalizeName(name);

  const existing = await prisma.dish.findUnique({
    where: {
      foodSpotId_normalizedName: {
        foodSpotId,
        normalizedName: norm,
      },
    },
  });

  if (existing) {
    return NextResponse.json({ dish: existing, reused: true });
  }

  const dish = await prisma.dish.create({
    data: {
      foodSpotId,
      name: name.trim(),
      normalizedName: norm,
      foodCategory,
      description: description?.trim() || null,
      latestPriceInr: priceInr ?? null,
      minPriceInr: priceInr ?? null,
      maxPriceInr: priceInr ?? null,
    },
  });

  return NextResponse.json({ dish, reused: false }, { status: 201 });
}
