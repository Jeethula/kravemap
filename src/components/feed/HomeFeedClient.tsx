"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Sparkles, Route, SlidersHorizontal, Flame } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LocationPicker } from "@/components/location/LocationPicker";
import { PostCard, type FeedPostItem } from "@/components/feed/PostCard";
import { StoryRow, type StoryGroup } from "@/components/feed/StoryRow";
import { FeedCardSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Button } from "@/components/ui/Button";
import { useLocationStore } from "@/lib/location-store";
import { cn } from "@/lib/utils";

const DIET_FILTERS = [
  { id: "ALL", label: "All" },
  { id: "VEG", label: "Veg (incl. Vegan)" },
  { id: "NON_VEG", label: "Non-Veg" },
  { id: "EGG", label: "Egg" },
  { id: "VEGAN", label: "Vegan only" },
];

export function HomeFeedClient({
  currentUser,
  unreadNotifications,
}: {
  currentUser: {
    id: string;
    username?: string | null;
    name?: string | null;
    image?: string | null;
    role?: string;
  } | null;
  unreadNotifications: number;
}) {
  const { activeLocation, radiusKm } = useLocationStore();
  const [tab, setTab] = useState<"nearby" | "following" | "trending">("trending");
  const [diet, setDiet] = useState("ALL");
  const [hiddenGemsOnly, setHiddenGemsOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<string>("");
  const loadMoreRef = useRef<HTMLDivElement>(null);

  const storiesQuery = useQuery<{ stories: StoryGroup[] }>({
    queryKey: ["stories", activeLocation.lat, activeLocation.lng, radiusKm, diet],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(activeLocation.lat),
        lng: String(activeLocation.lng),
        radiusKm: String(radiusKm),
        diet,
      });
      const res = await fetch(`/api/stories?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load stories");
      return res.json();
    },
  });

  const feedQuery = useInfiniteQuery<{
    items: FeedPostItem[];
    nextCursor: string | null;
  }>({
    queryKey: [
      "feed",
      tab,
      activeLocation.lat,
      activeLocation.lng,
      radiusKm,
      diet,
      hiddenGemsOnly,
      maxPrice,
    ],
    initialPageParam: null as string | null,
    queryFn: async ({ pageParam }) => {
      const params = new URLSearchParams({
        tab,
        lat: String(activeLocation.lat),
        lng: String(activeLocation.lng),
        radiusKm: String(radiusKm),
        diet,
        ...(hiddenGemsOnly ? { hiddenGems: "1" } : {}),
        ...(maxPrice ? { maxPrice } : {}),
        ...(pageParam ? { cursor: String(pageParam) } : {}),
      });
      const res = await fetch(`/api/posts?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load feed");
      return res.json();
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
  });

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          feedQuery.hasNextPage &&
          !feedQuery.isFetchingNextPage
        ) {
          feedQuery.fetchNextPage();
        }
      },
      { rootMargin: "300px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [feedQuery]);

  const posts = feedQuery.data?.pages.flatMap((p) => p.items) ?? [];

  const rightSidebar = (
    <div className="space-y-5">
      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <Flame className="h-4 w-4 text-turmeric" />
          <span>Dish-first philosophy</span>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          Every post on KraveMap starts with a specific dish at a real spot —
          from heritage messes to unlisted night carts.
        </p>
        <Link
          href="/create"
          className="flex w-full items-center justify-center rounded-xl bg-grape px-4 py-2 text-xs font-semibold text-paper hover:brightness-110"
        >
          Recommend a Dish
        </Link>
      </div>

      <div className="rounded-2xl border border-line bg-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-sm font-bold text-ink">
            <Route className="h-4 w-4 text-pin" />
            Food Trails
          </span>
          <Link href="/trails" className="text-xs font-medium text-pin hover:underline">
            View all
          </Link>
        </div>
        <p className="text-xs text-muted">
          Multi-stop eating walks curated by locals in Coimbatore, Chennai &
          Madurai.
        </p>
      </div>
    </div>
  );

  return (
    <AppShell
      currentUser={currentUser}
      unreadNotifications={unreadNotifications}
      locationSlot={<LocationPicker compact />}
      rightSidebar={rightSidebar}
    >
      <div className="mx-auto max-w-2xl px-3 sm:px-6 py-4 space-y-5">
        {/* Feed Tabs */}
        <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
          <div className="flex gap-1" role="tablist" aria-label="Feed mode">
            {(
              [
                { id: "nearby", label: "Nearby" },
                { id: "following", label: "Following" },
                { id: "trending", label: "Trending" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer",
                  tab === t.id
                    ? "bg-grape text-paper"
                    : "text-muted hover:bg-block hover:text-ink"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="hidden sm:block">
            <LocationPicker compact />
          </div>
        </div>

        {/* FoodSpot Stories */}
        {storiesQuery.data?.stories && storiesQuery.data.stories.length > 0 && (
          <section aria-label="Recent food spot stories">
            <StoryRow stories={storiesQuery.data.stories} />
          </section>
        )}

        {/* Dietary & Discovery Filters */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="inline-flex items-center gap-1 text-xs font-mono text-muted shrink-0">
            <SlidersHorizontal className="h-3.5 w-3.5" />
          </span>
          {DIET_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDiet(f.id)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                diet === f.id
                  ? "bg-pin-soft text-grape border border-pin/30 font-semibold"
                  : "border border-line bg-card text-ink hover:bg-block"
              )}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setHiddenGemsOnly((v) => !v)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
              hiddenGemsOnly
                ? "bg-turmeric text-[#1E1724] font-semibold"
                : "border border-line bg-card text-ink hover:bg-block"
            )}
          >
            <Sparkles className="h-3 w-3" />
            Hidden Gems
          </button>
          <select
            aria-label="Maximum price filter"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="shrink-0 rounded-full border border-line bg-card px-3 py-1 text-xs font-medium text-ink"
          >
            <option value="">Any price</option>
            <option value="100">Under ₹100</option>
            <option value="250">Under ₹250</option>
            <option value="500">Under ₹500</option>
          </select>
        </div>

        {/* Feed Content */}
        {feedQuery.isLoading ? (
          <div className="space-y-4">
            <FeedCardSkeleton />
            <FeedCardSkeleton />
          </div>
        ) : feedQuery.isError ? (
          <ErrorState onRetry={() => feedQuery.refetch()} />
        ) : posts.length === 0 ? (
          <EmptyState
            title={
              tab === "following"
                ? "Follow explorers to see their dishes"
                : `No dishes found within ${radiusKm} km of ${activeLocation.city}`
            }
            description={
              tab === "following"
                ? "Switch to Nearby or Explore to discover local foodies."
                : "Try expanding your radius, clearing filters, or pinning the first dish here!"
            }
            action={
              <div className="flex gap-2">
                <Link href="/create">
                  <Button size="sm">Post a Dish</Button>
                </Link>
                {tab === "following" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setTab("nearby")}
                  >
                    Browse Nearby
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <div className="space-y-5">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isAuthenticated={Boolean(currentUser)}
              />
            ))}
            <div ref={loadMoreRef} className="py-4 text-center">
              {feedQuery.isFetchingNextPage && (
                <p className="font-mono text-xs text-muted">Loading more dishes…</p>
              )}
              {!feedQuery.hasNextPage && posts.length > 0 && (
                <p className="font-mono text-xs text-muted">
                  You&apos;ve reached the end of this radius.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
