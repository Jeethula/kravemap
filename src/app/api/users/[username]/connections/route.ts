import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const { username } = await params;
  const profile = await prisma.userProfile.findUnique({
    where: { username },
    select: { userId: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "User not found" }, { status: 404 });
  }

  const [followers, following, kraves, comments, receivedKraves, highestPost] =
    await Promise.all([
      prisma.follow.findMany({
        where: { followingId: profile.userId },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          follower: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: { username: true, displayName: true, avatarUrl: true },
              },
            },
          },
        },
      }),
      prisma.follow.findMany({
        where: { followerId: profile.userId },
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          following: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: { username: true, displayName: true, avatarUrl: true },
              },
            },
          },
        },
      }),
      prisma.krave.findMany({
        where: {
          userId: profile.userId,
          post: { deletedAt: null, moderationStatus: "APPROVED" },
        },
        orderBy: { createdAt: "desc" },
        take: 30,
        include: {
          post: {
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
            },
          },
        },
      }),
      prisma.comment.findMany({
        where: {
          authorId: profile.userId,
          deletedAt: null,
          moderationStatus: "APPROVED",
        },
        orderBy: { createdAt: "desc" },
        take: 40,
        include: {
          post: {
            select: {
              id: true,
              dish: { select: { name: true } },
              foodSpot: { select: { name: true } },
            },
          },
        },
      }),
      prisma.krave.findMany({
        where: {
          post: { authorId: profile.userId, deletedAt: null },
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              image: true,
              profile: {
                select: { username: true, displayName: true, avatarUrl: true },
              },
            },
          },
        },
      }),
      prisma.post.findFirst({
        where: {
          authorId: profile.userId,
          deletedAt: null,
          moderationStatus: "APPROVED",
        },
        orderBy: { kraveCount: "desc" },
        select: {
          id: true,
          kraveCount: true,
          dish: { select: { name: true } },
          foodSpot: { select: { name: true } },
        },
      }),
    ]);

  // Aggregate Krave Fans (users who kraved this creator's posts most)
  const fanMap = new Map<
    string,
    {
      user: (typeof receivedKraves)[number]["user"];
      kraveCount: number;
    }
  >();
  for (const k of receivedKraves) {
    if (k.userId === profile.userId) continue;
    const existing = fanMap.get(k.userId);
    if (existing) {
      existing.kraveCount += 1;
    } else {
      fanMap.set(k.userId, { user: k.user, kraveCount: 1 });
    }
  }
  const kraveFans = Array.from(fanMap.values())
    .sort((a, b) => b.kraveCount - a.kraveCount)
    .slice(0, 20);

  return NextResponse.json({
    followers: followers.map((f) => f.follower),
    following: following.map((f) => f.following),
    kravedPosts: kraves.map((k) => k.post),
    commentsHistory: comments,
    totalKravesReceived: receivedKraves.length,
    highestKravedPost: highestPost,
    kraveFans,
  });
}
