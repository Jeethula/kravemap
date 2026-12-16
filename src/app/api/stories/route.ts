import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { expandDietaryFilter, findNearbySpotDistances } from "@/lib/geo";

export async function GET(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  const sp = req.nextUrl.searchParams;
  const lat = Number(sp.get("lat") || "11.0168");
  const lng = Number(sp.get("lng") || "76.9558");
  const radiusKm = Math.min(50, Math.max(1, Number(sp.get("radiusKm") || "25")));
  const diet = sp.get("diet");

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const nearby = await findNearbySpotDistances({ lat, lng }, radiusKm);
  const nearbyIds = nearby.map((n) => n.id);
  const distMap = new Map(nearby.map((n) => [n.id, n.distanceKm]));

  if (nearbyIds.length === 0) {
    return NextResponse.json({ stories: [] });
  }

  const dietaryCategories = expandDietaryFilter(diet);

  const recentPosts = await prisma.post.findMany({
    where: {
      foodSpotId: { in: nearbyIds },
      createdAt: { gte: sevenDaysAgo },
      deletedAt: null,
      moderationStatus: "APPROVED",
      ...(dietaryCategories ? { foodCategory: { in: dietaryCategories } } : {}),
    },
    orderBy: { createdAt: "desc" },
    include: {
      foodSpot: {
        select: {
          id: true,
          name: true,
          slug: true,
          locality: true,
          city: true,
          latitude: true,
          longitude: true,
        },
      },
      dish: {
        select: { id: true, name: true },
      },
      author: {
        select: {
          id: true,
          name: true,
          profile: { select: { username: true, displayName: true } },
        },
      },
      media: {
        orderBy: { sortOrder: "asc" },
        take: 1,
      },
    },
    take: 80,
  });

  const views = userId
    ? await prisma.storyView.findMany({
        where: { userId, foodSpotId: { in: nearbyIds } },
      })
    : [];
  const viewedMap = new Map(views.map((v) => [v.foodSpotId, v.viewedAt]));

  // Group by FoodSpot
  const grouped = new Map<
    string,
    {
      foodSpot: (typeof recentPosts)[number]["foodSpot"];
      distanceKm: number;
      coverImage: string | null;
      latestAt: Date;
      viewed: boolean;
      posts: Array<{
        id: string;
        dishName: string;
        foodCategory: string;
        priceInr: number | null;
        specialty: string | null;
        contributorUsername: string | null;
        contributorName: string;
        mediaUrl: string | null;
        mediaType: "IMAGE" | "VIDEO";
        createdAt: Date;
      }>;
    }
  >();

  for (const post of recentPosts) {
    const media = post.media[0];
    if (!media) continue;
    const existing = grouped.get(post.foodSpotId);
    const storyItem = {
      id: post.id,
      dishName: post.dish.name,
      foodCategory: post.foodCategory,
      priceInr: post.priceInr,
      specialty: post.specialty,
      contributorUsername: post.author.profile?.username ?? null,
      contributorName:
        post.author.profile?.displayName || post.author.name || "Explorer",
      mediaUrl: media.url,
      mediaType: media.type,
      createdAt: post.createdAt,
    };

    if (!existing) {
      const viewedAt = viewedMap.get(post.foodSpotId);
      grouped.set(post.foodSpotId, {
        foodSpot: post.foodSpot,
        distanceKm: distMap.get(post.foodSpotId) ?? 0,
        coverImage: media.thumbnailUrl || media.url,
        latestAt: post.createdAt,
        viewed: Boolean(viewedAt && viewedAt >= post.createdAt),
        posts: [storyItem],
      });
    } else {
      existing.posts.push(storyItem);
    }
  }

  const stories = Array.from(grouped.values()).sort((a, b) => {
    if (a.viewed !== b.viewed) return a.viewed ? 1 : -1;
    return b.latestAt.getTime() - a.latestAt.getTime();
  });

  return NextResponse.json({ stories });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ ok: true });
  }
  const body = await req.json().catch(() => null);
  const foodSpotId = body?.foodSpotId as string | undefined;
  const lastViewedPostId = body?.lastViewedPostId as string | undefined;
  if (!foodSpotId) {
    return NextResponse.json({ error: "Missing foodSpotId" }, { status: 400 });
  }

  await prisma.storyView.upsert({
    where: {
      userId_foodSpotId: { userId: session.user.id, foodSpotId },
    },
    update: { viewedAt: new Date(), lastViewedPostId },
    create: {
      userId: session.user.id,
      foodSpotId,
      lastViewedPostId,
    },
  });

  return NextResponse.json({ ok: true });
}
