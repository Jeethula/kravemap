import React from "react";
import { notFound, redirect } from "next/navigation";
import { MapPin } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/AppShell";
import { ProfileActions } from "@/components/profile/ProfileActions";
import { ProfileSocialView } from "@/components/profile/ProfileSocialView";

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await auth();
  const viewerId = session?.user?.id;

  const profile = await prisma.userProfile.findUnique({
    where: { username },
    include: {
      user: {
        select: {
          id: true,
          image: true,
          deletedAt: true,
          _count: {
            select: {
              followers: true,
              following: true,
            },
          },
        },
      },
    },
  });

  if (!profile || profile.user.deletedAt) {
    if (!session?.user?.id) {
      redirect("/login");
    }
    notFound();
  }

  const posts = await prisma.post.findMany({
    where: {
      authorId: profile.userId,
      deletedAt: null,
      moderationStatus: "APPROVED",
    },
    orderBy: { createdAt: "desc" },
    take: 30,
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
  });

  const exploredSpots = new Set(posts.map((p) => p.foodSpotId)).size;

  const [isFollowing, isBlocked] =
    viewerId && viewerId !== profile.userId
      ? await Promise.all([
          prisma.follow.findUnique({
            where: {
              followerId_followingId: {
                followerId: viewerId,
                followingId: profile.userId,
              },
            },
          }),
          prisma.userBlock.findUnique({
            where: {
              blockerId_blockedId: {
                blockerId: viewerId,
                blockedId: profile.userId,
              },
            },
          }),
        ])
      : [null, null];

  const avatar = profile.avatarUrl || profile.user.image;

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
        <div className="rounded-3xl border border-line bg-card p-6 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-pin-soft text-grape flex items-center justify-center text-2xl font-bold overflow-hidden shrink-0">
                {avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatar}
                    alt={profile.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  profile.displayName[0]?.toUpperCase()
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold text-ink">
                  {profile.displayName}
                </h1>
                <p className="font-mono text-xs text-muted">
                  @{profile.username}
                </p>
                {profile.preferredCity && (
                  <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted">
                    <MapPin className="h-3.5 w-3.5 text-pin" />
                    Exploring {profile.preferredCity}
                  </p>
                )}
              </div>
            </div>

            <ProfileActions
              username={profile.username}
              isSelf={viewerId === profile.userId}
              initialFollowing={Boolean(isFollowing)}
              initialBlocked={Boolean(isBlocked)}
              isAuthenticated={Boolean(viewerId)}
            />
          </div>

          {profile.bio && <p className="text-sm text-ink/90">{profile.bio}</p>}
        </div>

        <ProfileSocialView
          username={profile.username}
          posts={posts}
          followerCount={profile.user._count.followers}
          followingCount={profile.user._count.following}
          exploredSpotsCount={exploredSpots}
          isAuthenticated={Boolean(viewerId)}
        />
      </div>
    </AppShell>
  );
}
