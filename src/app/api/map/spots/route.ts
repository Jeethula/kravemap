import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { expandDietaryFilter, findNearbySpotDistances } from "@/lib/geo";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat") || "11.0168");
  const lng = Number(sp.get("lng") || "76.9558");
  const radiusKm = Math.min(50, Math.max(1, Number(sp.get("radiusKm") || "25")));
  const diet = sp.get("diet");
  const dietaryCategories = expandDietaryFilter(diet);

  const nearby = await findNearbySpotDistances({ lat, lng }, radiusKm);
  if (nearby.length === 0) {
    return NextResponse.json({ spots: [] });
  }

  const distMap = new Map(nearby.map((n) => [n.id, n.distanceKm]));
  const spots = await prisma.foodSpot.findMany({
    where: {
      id: { in: nearby.map((n) => n.id) },
      moderationStatus: "APPROVED",
      mergedIntoId: null,
      posts: {
        some: {
          deletedAt: null,
          moderationStatus: "APPROVED",
          ...(dietaryCategories
            ? { foodCategory: { in: dietaryCategories } }
            : {}),
        },
      },
    },
    include: {
      dishes: {
        where: {
          moderationStatus: "APPROVED",
          mergedIntoId: null,
          ...(dietaryCategories
            ? { foodCategory: { in: dietaryCategories } }
            : {}),
        },
        orderBy: { kraveCount: "desc" },
        take: 4,
        select: {
          id: true,
          name: true,
          foodCategory: true,
          kraveCount: true,
          latestPriceInr: true,
        },
      },
      posts: {
        where: { deletedAt: null, moderationStatus: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 4,
        select: {
          id: true,
          authorId: true,
          media: { take: 1, select: { url: true, thumbnailUrl: true } },
        },
      },
    },
  });

  const formatted = spots
    .map((s) => {
      const contributors = new Set(s.posts.map((p) => p.authorId)).size;
      const photos = s.posts
        .map((p) => p.media[0]?.thumbnailUrl || p.media[0]?.url)
        .filter((u): u is string => Boolean(u));

      return {
        id: s.id,
        name: s.name,
        slug: s.slug,
        placeCategory: s.placeCategory,
        address: s.address,
        locality: s.locality,
        city: s.city,
        latitude: s.latitude,
        longitude: s.longitude,
        distanceKm: distMap.get(s.id) ?? 0,
        contributorCount: contributors,
        topDishes: s.dishes,
        photos,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return NextResponse.json({ spots: formatted });
}
