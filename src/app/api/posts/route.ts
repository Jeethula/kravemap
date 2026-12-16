import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { FoodCategory, MediaType } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { RANKING_WEIGHTS, serverEnv } from "@/lib/env";
import {
  expandDietaryFilter,
  findNearbySpotDistances,
  haversineDistanceKm,
} from "@/lib/geo";
import { normalizeName } from "@/lib/utils";
import { checkRateLimit } from "@/lib/rate-limit";

const createPostSchema = z.object({
  foodSpotId: z.string().min(1, "Food spot is required"),
  dishId: z.string().optional().nullable(),
  dishName: z.string().min(2, "Dish name is required").max(120),
  foodCategory: z.nativeEnum(FoodCategory),
  dishDescription: z.string().max(500).optional().nullable(),
  thoughts: z.string().max(1000).optional().nullable(),
  specialty: z.string().max(280).optional().nullable(),
  priceInr: z.number().int().min(1).max(100000).optional().nullable(),
  visitDate: z.string().optional().nullable(),
  tagSlugs: z.array(z.string()).max(4).optional(),
  voiceNoteUrl: z.string().max(500).optional().nullable(),
  voiceNoteDurationSec: z.number().int().min(1).max(60).optional().nullable(),
  voiceNoteLanguage: z.string().max(30).optional().nullable(),
  media: z
    .array(
      z.object({
        type: z.nativeEnum(MediaType).default(MediaType.IMAGE),
        url: z.string().min(1),
        thumbnailUrl: z.string().optional().nullable(),
        width: z.number().int().optional().nullable(),
        height: z.number().int().optional().nullable(),
        durationSec: z.number().int().optional().nullable(),
        isCover: z.boolean().default(false),
        mimeType: z.string().optional().nullable(),
        sizeBytes: z.number().int().optional().nullable(),
        uploadId: z.string().optional().nullable(),
      })
    )
    .min(1, "At least one photo or video is required")
    .max(serverEnv.MAX_MEDIA_PER_POST),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;

  const sp = req.nextUrl.searchParams;
  const tab = (sp.get("tab") || "nearby") as "nearby" | "following" | "trending";
  const lat = Number(sp.get("lat") || "11.0168");
  const lng = Number(sp.get("lng") || "76.9558");
  const radiusKm = Math.min(50, Math.max(1, Number(sp.get("radiusKm") || "25")));
  const diet = sp.get("diet");
  const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : undefined;
  const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined;
  const hiddenGems = sp.get("hiddenGems") === "1";
  const cursor = sp.get("cursor");
  const limit = Math.min(20, Math.max(1, Number(sp.get("limit") || "10")));

  // Exclude blocked users
  let blockedIds: string[] = [];
  let followingIds: string[] = [];
  if (userId) {
    const [blocks, follows] = await Promise.all([
      prisma.userBlock.findMany({
        where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
        select: { blockerId: true, blockedId: true },
      }),
      tab === "following"
        ? prisma.follow.findMany({
            where: { followerId: userId },
            select: { followingId: true },
          })
        : Promise.resolve([]),
    ]);
    blockedIds = blocks.map((b) =>
      b.blockerId === userId ? b.blockedId : b.blockerId
    );
    followingIds = follows.map((f) => f.followingId);
  }

  if (tab === "following" && (!userId || followingIds.length === 0)) {
    return NextResponse.json({ items: [], nextCursor: null });
  }

  let spotDistanceMap = new Map<string, number>();
  let nearbySpotIds: string[] | undefined;

  if (tab === "nearby") {
    const nearby = await findNearbySpotDistances({ lat, lng }, radiusKm);
    spotDistanceMap = new Map(nearby.map((n) => [n.id, n.distanceKm]));
    nearbySpotIds = nearby.map((n) => n.id);
    if (nearbySpotIds.length === 0) {
      return NextResponse.json({ items: [], nextCursor: null });
    }
  }

  const dietaryCategories = expandDietaryFilter(diet);

  const posts = await prisma.post.findMany({
    where: {
      moderationStatus: "APPROVED",
      deletedAt: null,
      ...(blockedIds.length > 0 ? { authorId: { notIn: blockedIds } } : {}),
      ...(tab === "following" ? { authorId: { in: followingIds } } : {}),
      ...(nearbySpotIds ? { foodSpotId: { in: nearbySpotIds } } : {}),
      ...(dietaryCategories ? { foodCategory: { in: dietaryCategories } } : {}),
      ...(hiddenGems ? { isHiddenGem: true } : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            priceInr: {
              ...(minPrice !== undefined ? { gte: minPrice } : {}),
              ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
            },
          }
        : {}),
    },
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit + 1,
    orderBy:
      tab === "trending"
        ? [{ kraveCount: "desc" }, { createdAt: "desc" }]
        : [{ createdAt: "desc" }],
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
      foodSpot: {
        select: {
          id: true,
          name: true,
          slug: true,
          placeCategory: true,
          address: true,
          locality: true,
          city: true,
          latitude: true,
          longitude: true,
        },
      },
      dish: {
        select: {
          id: true,
          name: true,
          foodCategory: true,
          contributorCount: true,
          kraveCount: true,
        },
      },
      media: {
        orderBy: { sortOrder: "asc" },
      },
      tags: {
        include: { tag: true },
      },
      ...(userId
        ? {
            kraves: { where: { userId }, select: { id: true } },
            savedItems: { where: { userId }, select: { id: true } },
          }
        : {}),
    },
  });

  const hasMore = posts.length > limit;
  const sliced = hasMore ? posts.slice(0, limit) : posts;
  const nextCursor = hasMore ? sliced[sliced.length - 1]?.id ?? null : null;

  const items = sliced.map((post) => {
    const distanceKm =
      spotDistanceMap.get(post.foodSpotId) ??
      haversineDistanceKm(
        { lat, lng },
        { lat: post.foodSpot.latitude, lng: post.foodSpot.longitude }
      );

    // Configurable ranking score for transparency
    const ageHours = Math.max(
      1,
      (Date.now() - post.createdAt.getTime()) / (1000 * 60 * 60)
    );
    const w = RANKING_WEIGHTS.nearby;
    const distanceScore = Math.max(0, 1 - distanceKm / Math.max(1, radiusKm));
    const freshnessScore = Math.exp(-ageHours / w.halfLifeHours);
    const engagementScore = Math.min(1, (post.kraveCount + post.commentCount * 1.5) / 50);
    const diversityScore = Math.min(1, (post.dish.contributorCount || 1) / 5);
    const score =
      distanceScore * w.distanceWeight +
      freshnessScore * w.freshnessWeight +
      engagementScore * w.engagementWeight +
      diversityScore * w.contributorDiversityWeight;

    return {
      ...post,
      distanceKm,
      rankingScore: Number(score.toFixed(4)),
      viewerHasKraved: "kraves" in post && Array.isArray(post.kraves) ? post.kraves.length > 0 : false,
      viewerHasSaved: "savedItems" in post && Array.isArray(post.savedItems) ? post.savedItems.length > 0 : false,
    };
  });

  if (tab === "nearby" && !cursor) {
    items.sort((a, b) => b.rankingScore - a.rankingScore);
  }

  return NextResponse.json({ items, nextCursor });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`post-create:${session.user.id}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "You're posting too fast. Please wait a minute." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = createPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid post data" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const spot = await prisma.foodSpot.findUnique({
    where: { id: data.foodSpotId },
    select: { id: true, moderationStatus: true },
  });
  if (!spot || spot.moderationStatus === "REMOVED") {
    return NextResponse.json({ error: "Food spot not found" }, { status: 404 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const normDish = normalizeName(data.dishName);
    let dish = data.dishId
      ? await tx.dish.findUnique({ where: { id: data.dishId } })
      : null;

    if (!dish) {
      dish = await tx.dish.findUnique({
        where: {
          foodSpotId_normalizedName: {
            foodSpotId: spot.id,
            normalizedName: normDish,
          },
        },
      });
    }

    if (!dish) {
      dish = await tx.dish.create({
        data: {
          foodSpotId: spot.id,
          name: data.dishName.trim(),
          normalizedName: normDish,
          foodCategory: data.foodCategory,
          description: data.specialty?.trim() || data.dishDescription?.trim() || null,
          latestPriceInr: data.priceInr ?? null,
          minPriceInr: data.priceInr ?? null,
          maxPriceInr: data.priceInr ?? null,
          postCount: 1,
          contributorCount: 1,
        },
      });
    } else {
      const priorBySameUser = await tx.post.count({
        where: { dishId: dish.id, authorId: session.user.id, deletedAt: null },
      });
      await tx.dish.update({
        where: { id: dish.id },
        data: {
          postCount: { increment: 1 },
          ...(priorBySameUser === 0
            ? { contributorCount: { increment: 1 } }
            : {}),
          ...(data.priceInr != null
            ? {
                latestPriceInr: data.priceInr,
                minPriceInr:
                  dish.minPriceInr != null
                    ? Math.min(dish.minPriceInr, data.priceInr)
                    : data.priceInr,
                maxPriceInr:
                  dish.maxPriceInr != null
                    ? Math.max(dish.maxPriceInr, data.priceInr)
                    : data.priceInr,
              }
            : {}),
        },
      });
    }

    const isHiddenGem = Boolean(data.tagSlugs?.includes("hidden-gem"));
    const post = await tx.post.create({
      data: {
        authorId: session.user.id,
        foodSpotId: spot.id,
        dishId: dish.id,
        foodCategory: data.foodCategory,
        dishDescription: data.dishDescription?.trim() || null,
        thoughts: data.thoughts?.trim() || null,
        specialty: data.specialty?.trim() || null,
        priceInr: data.priceInr ?? null,
        visitDate: data.visitDate ? new Date(data.visitDate) : null,
        voiceNoteUrl: data.voiceNoteUrl || null,
        voiceNoteDurationSec: data.voiceNoteDurationSec ?? null,
        voiceNoteLanguage: data.voiceNoteLanguage || null,
        isHiddenGem,
        media: {
          create: data.media.map((m, idx) => ({
            type: m.type,
            url: m.url,
            thumbnailUrl: m.thumbnailUrl || null,
            width: m.width ?? null,
            height: m.height ?? null,
            durationSec: m.durationSec ?? null,
            sortOrder: idx,
            isCover: m.isCover || idx === 0,
            mimeType: m.mimeType || null,
            sizeBytes: m.sizeBytes ?? null,
          })),
        },
      },
      include: {
        media: true,
        dish: true,
        foodSpot: true,
      },
    });

    if (data.tagSlugs && data.tagSlugs.length > 0) {
      const tags = await tx.recommendationTag.findMany({
        where: { slug: { in: data.tagSlugs } },
      });
      for (const tag of tags) {
        await tx.postRecommendationTag.create({
          data: {
            postId: post.id,
            tagId: tag.id,
            userId: session.user.id,
          },
        });
      }
    }

    const uploadIds = data.media
      .map((m) => m.uploadId)
      .filter((id): id is string => Boolean(id));
    if (uploadIds.length > 0) {
      await tx.mediaUpload.updateMany({
        where: { id: { in: uploadIds }, userId: session.user.id },
        data: { status: "ATTACHED" },
      });
    }

    return post;
  }, { maxWait: 10000, timeout: 20000 });

  return NextResponse.json({ post: result }, { status: 201 });
}
