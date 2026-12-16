import React from "react";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Flame, MapPin, Users } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/AppShell";
import { VegBadge } from "@/components/brand/VegBadge";
import { DishActions } from "@/components/dish/DishActions";
import { PostCard } from "@/components/feed/PostCard";
import { formatINR } from "@/lib/utils";

export default async function DishDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const userId = session?.user?.id;

  const dish = await prisma.dish.findUnique({
    where: { id },
    include: {
      foodSpot: true,
      posts: {
        where: { deletedAt: null, moderationStatus: "APPROVED" },
        orderBy: [{ kraveCount: "desc" }, { createdAt: "desc" }],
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

  if (!dish || dish.moderationStatus === "REMOVED") {
    notFound();
  }
  if (dish.mergedIntoId) {
    redirect(`/dish/${dish.mergedIntoId}`);
  }

  const [savedRecord, triedRecord] = userId
    ? await Promise.all([
        prisma.savedDish.findUnique({
          where: { userId_dishId: { userId, dishId: dish.id } },
        }),
        prisma.triedDish.findUnique({
          where: { userId_dishId: { userId, dishId: dish.id } },
        }),
      ])
    : [null, null];

  const priceDisplay =
    dish.minPriceInr &&
    dish.maxPriceInr &&
    dish.minPriceInr !== dish.maxPriceInr
      ? `${formatINR(dish.minPriceInr)} – ${formatINR(dish.maxPriceInr)}`
      : dish.latestPriceInr
        ? `~${formatINR(dish.latestPriceInr)}`
        : null;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${dish.foodSpot.latitude},${dish.foodSpot.longitude}`;

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
        <div className="rounded-3xl border border-line bg-card p-6 shadow-[var(--shadow-sm)] space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <VegBadge category={dish.foodCategory} showLabel size="md" />
              <h1 className="text-2xl sm:text-3xl font-bold text-ink">
                {dish.name}
              </h1>
              <Link
                href={`/spot/${dish.foodSpot.slug}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-grape hover:underline"
              >
                <MapPin className="h-4 w-4" />
                {dish.foodSpot.name} · {dish.foodSpot.city}
              </Link>
            </div>

            {priceDisplay && (
              <div className="rounded-2xl bg-turmeric/15 px-3.5 py-2 text-right">
                <p className="font-mono text-[10px] uppercase text-muted">
                  Reported price
                </p>
                <p className="font-mono text-base font-bold text-ink">
                  {priceDisplay}
                </p>
              </div>
            )}
          </div>

          {dish.description && (
            <p className="text-sm text-muted">{dish.description}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Flame className="h-4 w-4 text-turmeric" />
              {dish.kraveCount} kraves
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-4 w-4 text-pin" />
              {dish.contributorCount} contributors
            </span>
            <span>{dish.posts.length} recommendations</span>
          </div>

          <DishActions
            dishId={dish.id}
            firstPostId={dish.posts[0]?.id}
            initialSaved={Boolean(savedRecord)}
            initialTried={Boolean(triedRecord)}
            directionsUrl={directionsUrl}
            isAuthenticated={Boolean(session?.user)}
          />
        </div>

        <section className="space-y-4">
          <h2 className="text-lg font-bold text-ink">
            Community Recommendations ({dish.posts.length})
          </h2>
          <div className="space-y-5 max-w-2xl">
            {dish.posts.map((post) => (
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
