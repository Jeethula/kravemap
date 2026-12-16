import React from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { MapPin, Navigation, Plus, Users, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/AppShell";
import { VegBadge } from "@/components/brand/VegBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PostCard } from "@/components/feed/PostCard";
import { formatINR } from "@/lib/utils";

export default async function FoodSpotPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();

  // Check if slug was merged and redirected via alias
  const alias = await prisma.foodSpotAlias.findUnique({
    where: { oldSlug: slug },
    include: { foodSpot: { select: { slug: true } } },
  });
  if (alias?.foodSpot.slug) {
    redirect(`/spot/${alias.foodSpot.slug}`);
  }

  const spot = await prisma.foodSpot.findUnique({
    where: { slug },
    include: {
      dishes: {
        where: { moderationStatus: "APPROVED", mergedIntoId: null },
        orderBy: [{ kraveCount: "desc" }, { postCount: "desc" }],
      },
      posts: {
        where: { deletedAt: null, moderationStatus: "APPROVED" },
        orderBy: { createdAt: "desc" },
        take: 20,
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
  });

  if (!spot || spot.moderationStatus === "REMOVED") {
    notFound();
  }

  if (spot.mergedIntoId) {
    const target = await prisma.foodSpot.findUnique({
      where: { id: spot.mergedIntoId },
      select: { slug: true },
    });
    if (target) redirect(`/spot/${target.slug}`);
  }

  const distinctContributors = new Set(spot.posts.map((p) => p.authorId)).size;
  const hiddenGemCount = spot.posts.filter((p) => p.isHiddenGem).length;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${spot.latitude},${spot.longitude}`;

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        {/* Spot Header */}
        <div className="rounded-3xl border border-line bg-card p-6 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="pin">
                  {spot.placeCategory.replace(/_/g, " ")}
                </Badge>
                {hiddenGemCount > 0 && (
                  <Badge variant="turmeric">
                    <Sparkles className="h-3 w-3" />
                    Hidden Gem ({hiddenGemCount})
                  </Badge>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-ink">
                {spot.name}
              </h1>
              <p className="flex items-center gap-1.5 text-sm text-muted">
                <MapPin className="h-4 w-4 shrink-0 text-pin" />
                {spot.address}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" size="sm">
                  <Navigation className="h-4 w-4" />
                  Directions
                </Button>
              </a>
              <Link href="/create">
                <Button size="sm">
                  <Plus className="h-4 w-4" />
                  Add Recommendation
                </Button>
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 border-t border-line pt-3 font-mono text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-grape" />
              {distinctContributors} community contributors
            </span>
            <span>{spot.dishes.length} recommended dishes</span>
            <span>{spot.posts.length} posts</span>
          </div>
        </div>

        {/* Most Kraved Dishes */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-ink">
            Community-Recommended Dishes
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {spot.dishes.map((dish) => (
              <Link
                key={dish.id}
                href={`/dish/${dish.id}`}
                className="flex items-center justify-between rounded-2xl border border-line bg-card p-4 hover:border-pin"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <VegBadge category={dish.foodCategory} />
                    <h3 className="truncate font-bold text-sm text-ink">
                      {dish.name}
                    </h3>
                  </div>
                  {dish.description && (
                    <p className="truncate text-xs text-muted mt-0.5">
                      {dish.description}
                    </p>
                  )}
                </div>
                <div className="text-right shrink-0 ml-3 font-mono text-xs">
                  {dish.latestPriceInr && (
                    <p className="font-semibold text-ink">
                      ~{formatINR(dish.latestPriceInr)}
                    </p>
                  )}
                  <p className="text-muted">{dish.kraveCount} kraves</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent Community Posts */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-ink">Recent Posts</h2>
          <div className="space-y-5 max-w-2xl">
            {spot.posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isAuthenticated={Boolean(session?.user)}
              />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
