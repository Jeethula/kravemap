"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { safeFetchJson, safeStorage } from "@/lib/safe-fetch";
import { Search, X, Sparkles, Flame, MapPin, Route, User } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LocationPicker } from "@/components/location/LocationPicker";
import { VegBadge } from "@/components/brand/VegBadge";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn, formatINR } from "@/lib/utils";

const RECENT_KEY = "kravemap-recent-searches-v1";

export function ExploreClient({
  currentUser,
  initialFilter,
}: {
  currentUser: {
    id: string;
    username?: string | null;
    name?: string | null;
    image?: string | null;
    role?: string;
  } | null;
  initialFilter?: string;
}) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [diet, setDiet] = useState("ALL");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = safeStorage.get(RECENT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setRecentSearches(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = query.trim();
      setDebounced(trimmed);
      if (trimmed.length >= 2) {
        setRecentSearches((prev) => {
          const next = [trimmed, ...prev.filter((x) => x !== trimmed)].slice(0, 6);
          safeStorage.set(RECENT_KEY, JSON.stringify(next));
          return next;
        });
      }
    }, 280);
    return () => clearTimeout(t);
  }, [query]);

  const searchQuery = useQuery({
    queryKey: ["search", debounced, diet],
    queryFn: async () => {
      const params = new URLSearchParams({
        ...(debounced ? { q: debounced } : {}),
        diet,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return safeFetchJson<any>(`/api/search?${params.toString()}`);
    },
    placeholderData: keepPreviousData,
  });

  const data = searchQuery.data;

  return (
    <AppShell
      currentUser={currentUser}
      locationSlot={<LocationPicker compact />}
    >
      <div className="mx-auto max-w-4xl px-4 py-5 space-y-6">
        {/* Search Bar */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes, street carts, spots, cities, or @explorers..."
              aria-label="Search KraveMap"
              className="w-full rounded-2xl border border-line bg-card py-3.5 pl-12 pr-10 text-sm text-ink shadow-xs focus:border-pin focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {["ALL", "VEG", "NON_VEG", "EGG", "VEGAN"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDiet(d)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
                  diet === d
                    ? "bg-grape text-paper"
                    : "border border-line bg-card text-ink"
                )}
              >
                {d === "ALL"
                  ? "All"
                  : d === "VEG"
                    ? "Veg (incl. Vegan)"
                    : d === "NON_VEG"
                      ? "Non-Veg"
                      : d === "EGG"
                        ? "Egg"
                        : "Vegan"}
              </button>
            ))}
          </div>

          {/* Recent Searches */}
          {!debounced && recentSearches.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase text-muted">
                Recent:
              </span>
              {recentSearches.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setQuery(item)}
                  className="rounded-full border border-line bg-paper px-3 py-1 text-xs text-ink hover:border-pin cursor-pointer"
                >
                  {item}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setRecentSearches([]);
                  localStorage.removeItem(RECENT_KEY);
                }}
                className="font-mono text-[11px] text-muted hover:text-danger cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        {searchQuery.isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        ) : debounced ? (
          /* Organized Search Results */
          (data?.dishes?.length ?? 0) === 0 &&
          (data?.spots?.length ?? 0) === 0 &&
          (data?.posts?.length ?? 0) === 0 &&
          (data?.people?.length ?? 0) === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title={`No results for "${debounced}"`}
              description="Try a different dish name, food spot, city, or @username — or be the first to post it!"
              action={
                <Link href="/create">
                  <Button size="sm">Post a Dish</Button>
                </Link>
              }
            />
          ) : (
          <div className="space-y-8">
            {/* Dishes */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-ink">
                Dishes ({data?.dishes?.length ?? 0})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data?.dishes?.map(
                  (d: {
                    id: string;
                    name: string;
                    foodCategory: string;
                    latestPriceInr: number | null;
                    kraveCount: number;
                    foodSpot: { name: string; city: string };
                  }) => (
                    <Link
                      key={d.id}
                      href={`/dish/${d.id}`}
                      className="flex items-center justify-between rounded-2xl border border-line bg-card p-3.5 hover:border-pin"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <VegBadge category={d.foodCategory} />
                          <p className="truncate font-bold text-sm text-ink">
                            {d.name}
                          </p>
                        </div>
                        <p className="truncate text-xs text-muted mt-0.5">
                          {d.foodSpot.name} · {d.foodSpot.city}
                        </p>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        {d.latestPriceInr && (
                          <p className="font-mono text-xs font-semibold">
                            ~{formatINR(d.latestPriceInr)}
                          </p>
                        )}
                        <p className="font-mono text-[11px] text-muted">
                          {d.kraveCount} kraves
                        </p>
                      </div>
                    </Link>
                  )
                )}
              </div>
            </section>

            {/* Food Spots */}
            <section className="space-y-3">
              <h2 className="text-base font-bold text-ink">
                Food Spots ({data?.spots?.length ?? 0})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data?.spots?.map(
                  (s: {
                    id: string;
                    name: string;
                    slug: string;
                    locality?: string;
                    city: string;
                    _count: { posts: number; dishes: number };
                  }) => (
                    <Link
                      key={s.id}
                      href={`/spot/${s.slug}`}
                      className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 hover:border-pin"
                    >
                      <MapPin className="h-5 w-5 shrink-0 text-pin" />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-sm text-ink">
                          {s.name}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {[s.locality, s.city].filter(Boolean).join(", ")} ·{" "}
                          {s._count.dishes} dishes
                        </p>
                      </div>
                    </Link>
                  )
                )}
              </div>
            </section>

            {/* People */}
            {data?.people?.length > 0 && (
              <section className="space-y-3">
                <h2 className="text-base font-bold text-ink">
                  People ({data.people.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.people.map(
                    (p: {
                      userId: string;
                      username: string;
                      displayName: string;
                      bio?: string;
                    }) => (
                      <Link
                        key={p.userId}
                        href={`/u/${p.username}`}
                        className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 hover:border-pin"
                      >
                        <User className="h-5 w-5 shrink-0 text-grape" />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-sm text-ink">
                            {p.displayName}
                          </p>
                          <p className="truncate font-mono text-xs text-muted">
                            @{p.username}
                          </p>
                        </div>
                      </Link>
                    )
                  )}
                </div>
              </section>
            )}
          </div>
          )
        ) : (
          /* Default Discovery Sections */
          (data?.hiddenGems?.length ?? 0) === 0 &&
          (data?.trendingDishes?.length ?? 0) === 0 &&
          (data?.trails?.length ?? 0) === 0 ? (
            <EmptyState
              icon={<Sparkles className="h-6 w-6" />}
              title="Nothing discovered here yet"
              description="As the community posts dishes, hidden gems, trending favorites, and food trails will appear here."
              action={
                <Link href="/create">
                  <Button size="sm">Post the First Dish</Button>
                </Link>
              }
            />
          ) : (
          <div className="space-y-8">
            {/* Hidden Gems */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-turmeric" />
                <h2 className="text-lg font-bold text-ink">
                  {initialFilter === "hidden-gems"
                    ? "Hidden Gems"
                    : "Community Hidden Gems"}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {data?.hiddenGems?.map(
                  (p: {
                    id: string;
                    foodCategory: string;
                    specialty?: string;
                    dish: { name: string };
                    foodSpot: { name: string; city: string };
                    media: Array<{ url: string }>;
                  }) => (
                    <Link
                      key={p.id}
                      href={`/post/${p.id}`}
                      className="group rounded-2xl border border-line bg-card overflow-hidden hover:border-pin"
                    >
                      {p.media[0] && (
                        <div className="aspect-[4/3] bg-block overflow-hidden">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={p.media[0].url}
                            alt={p.dish.name}
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                          />
                        </div>
                      )}
                      <div className="p-3.5 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <VegBadge category={p.foodCategory} />
                          <h3 className="truncate font-bold text-sm text-ink">
                            {p.dish.name}
                          </h3>
                        </div>
                        <p className="truncate text-xs text-grape font-medium">
                          {p.foodSpot.name} · {p.foodSpot.city}
                        </p>
                        {p.specialty && (
                          <p className="line-clamp-2 text-xs text-muted">
                            {p.specialty}
                          </p>
                        )}
                      </div>
                    </Link>
                  )
                )}
              </div>
            </section>

            {/* Trending Dishes */}
            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-turmeric" />
                <h2 className="text-lg font-bold text-ink">Trending Dishes</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data?.trendingDishes?.map(
                  (d: {
                    id: string;
                    name: string;
                    foodCategory: string;
                    kraveCount: number;
                    contributorCount: number;
                    foodSpot: { name: string; city: string };
                  }) => (
                    <Link
                      key={d.id}
                      href={`/dish/${d.id}`}
                      className="flex items-center justify-between rounded-2xl border border-line bg-card p-4 hover:border-pin"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <VegBadge category={d.foodCategory} />
                          <span className="truncate font-bold text-sm text-ink">
                            {d.name}
                          </span>
                        </div>
                        <p className="truncate text-xs text-muted mt-0.5">
                          {d.foodSpot.name} · {d.foodSpot.city}
                        </p>
                      </div>
                      <Badge variant="pin">{d.kraveCount} kraves</Badge>
                    </Link>
                  )
                )}
              </div>
            </section>

            {/* Food Trails */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Route className="h-5 w-5 text-pin" />
                  <h2 className="text-lg font-bold text-ink">Food Trails</h2>
                </div>
                <Link
                  href="/trails"
                  className="text-xs font-semibold text-pin hover:underline"
                >
                  All trails
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {data?.trails?.map(
                  (t: {
                    id: string;
                    title: string;
                    city: string;
                    _count: { stops: number };
                  }) => (
                    <Link
                      key={t.id}
                      href={`/trail/${t.id}`}
                      className="rounded-2xl border border-line bg-card p-4 hover:border-pin space-y-1"
                    >
                      <h3 className="font-bold text-sm text-ink">{t.title}</h3>
                      <p className="font-mono text-xs text-muted">
                        {t.city} · {t._count.stops} stops
                      </p>
                    </Link>
                  )
                )}
              </div>
            </section>
          </div>
          )
        )}
      </div>
    </AppShell>
  );
}
