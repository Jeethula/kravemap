import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { expandDietaryFilter } from "@/lib/geo";
import { normalizeName } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  const diet = req.nextUrl.searchParams.get("diet");
  const dietaryCategories = expandDietaryFilter(diet);
  const norm = normalizeName(q);

  if (!q) {
    const [trendingDishes, hiddenGems, trails] = await Promise.all([
      prisma.dish.findMany({
        where: {
          moderationStatus: "APPROVED",
          mergedIntoId: null,
          ...(dietaryCategories ? { foodCategory: { in: dietaryCategories } } : {}),
        },
        include: {
          foodSpot: {
            select: { id: true, name: true, slug: true, city: true, locality: true },
          },
          posts: {
            where: { deletedAt: null, moderationStatus: "APPROVED" },
            take: 1,
            orderBy: { kraveCount: "desc" },
            include: { media: { take: 1 } },
          },
        },
        orderBy: [{ kraveCount: "desc" }, { contributorCount: "desc" }],
        take: 8,
      }),
      prisma.post.findMany({
        where: {
          isHiddenGem: true,
          deletedAt: null,
          moderationStatus: "APPROVED",
          ...(dietaryCategories ? { foodCategory: { in: dietaryCategories } } : {}),
        },
        include: {
          dish: { select: { id: true, name: true } },
          foodSpot: { select: { id: true, name: true, slug: true, city: true } },
          media: { take: 1 },
        },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.foodTrail.findMany({
        where: { isPublic: true },
        include: {
          author: {
            select: {
              name: true,
              profile: { select: { username: true, displayName: true } },
            },
          },
          _count: { select: { stops: true } },
        },
        orderBy: { saveCount: "desc" },
        take: 4,
      }),
    ]);

    return NextResponse.json({
      dishes: [],
      spots: [],
      posts: [],
      people: [],
      trendingDishes,
      hiddenGems,
      trails,
    });
  }

  const [dishes, spots, posts, people] = await Promise.all([
    prisma.dish.findMany({
      where: {
        moderationStatus: "APPROVED",
        mergedIntoId: null,
        ...(dietaryCategories ? { foodCategory: { in: dietaryCategories } } : {}),
        OR: [
          { normalizedName: { contains: norm } },
          { name: { contains: q, mode: "insensitive" } },
          { description: { contains: q, mode: "insensitive" } },
        ],
      },
      include: {
        foodSpot: {
          select: { id: true, name: true, slug: true, city: true, locality: true },
        },
      },
      orderBy: [{ kraveCount: "desc" }, { postCount: "desc" }],
      take: 12,
    }),
    prisma.foodSpot.findMany({
      where: {
        moderationStatus: "APPROVED",
        mergedIntoId: null,
        OR: [
          { normalizedName: { contains: norm } },
          { name: { contains: q, mode: "insensitive" } },
          { locality: { contains: q, mode: "insensitive" } },
          { city: { contains: q, mode: "insensitive" } },
        ],
      },
      include: { _count: { select: { posts: true, dishes: true } } },
      take: 12,
    }),
    prisma.post.findMany({
      where: {
        deletedAt: null,
        moderationStatus: "APPROVED",
        ...(dietaryCategories ? { foodCategory: { in: dietaryCategories } } : {}),
        OR: [
          { specialty: { contains: q, mode: "insensitive" } },
          { thoughts: { contains: q, mode: "insensitive" } },
          { dish: { normalizedName: { contains: norm } } },
          { foodSpot: { normalizedName: { contains: norm } } },
        ],
      },
      include: {
        dish: { select: { id: true, name: true } },
        foodSpot: { select: { id: true, name: true, slug: true, city: true } },
        media: { take: 1 },
        author: {
          select: {
            name: true,
            profile: { select: { username: true, displayName: true } },
          },
        },
      },
      orderBy: { kraveCount: "desc" },
      take: 12,
    }),
    prisma.userProfile.findMany({
      where: {
        OR: [
          { username: { contains: q.toLowerCase(), mode: "insensitive" } },
          { displayName: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        userId: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
      },
      take: 10,
    }),
  ]);

  return NextResponse.json({
    dishes,
    spots,
    posts,
    people,
    trendingDishes: [],
    hiddenGems: [],
    trails: [],
  });
}
