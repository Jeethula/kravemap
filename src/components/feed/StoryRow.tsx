"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Navigation,
  ExternalLink,
} from "lucide-react";
import { VegBadge } from "@/components/brand/VegBadge";
import { cn, formatDistanceKm, formatINR } from "@/lib/utils";

export interface StoryGroup {
  foodSpot: {
    id: string;
    name: string;
    slug: string;
    locality?: string | null;
    city: string;
    latitude: number;
    longitude: number;
  };
  distanceKm: number;
  coverImage: string | null;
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
  }>;
}

export function StoryRow({ stories }: { stories: StoryGroup[] }) {
  const [activeGroupIdx, setActiveGroupIdx] = useState<number | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const activeGroup =
    activeGroupIdx !== null ? stories[activeGroupIdx] ?? null : null;
  const activeSlide = activeGroup?.posts[activeSlideIdx] ?? null;

  useEffect(() => {
    if (!activeGroup || !activeSlide || paused) return;
    if (activeSlide.mediaType === "VIDEO") return;

    const timer = setTimeout(() => {
      if (activeSlideIdx < activeGroup.posts.length - 1) {
        setActiveSlideIdx((i) => i + 1);
      } else if (activeGroupIdx! < stories.length - 1) {
        setActiveGroupIdx((g) => (g ?? 0) + 1);
        setActiveSlideIdx(0);
      } else {
        setActiveGroupIdx(null);
      }
    }, 5000);

    return () => clearTimeout(timer);
  }, [activeGroup, activeSlide, activeSlideIdx, activeGroupIdx, paused, stories.length]);

  useEffect(() => {
    if (!activeGroup || !activeSlide) return;
    fetch("/api/stories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        foodSpotId: activeGroup.foodSpot.id,
        lastViewedPostId: activeSlide.id,
      }),
    }).catch(() => {});
  }, [activeGroup, activeSlide]);

  if (stories.length === 0) return null;

  function goNext() {
    if (!activeGroup) return;
    if (activeSlideIdx < activeGroup.posts.length - 1) {
      setActiveSlideIdx((i) => i + 1);
    } else if (activeGroupIdx! < stories.length - 1) {
      setActiveGroupIdx((g) => (g ?? 0) + 1);
      setActiveSlideIdx(0);
    } else {
      setActiveGroupIdx(null);
    }
  }

  function goPrev() {
    if (!activeGroup) return;
    if (activeSlideIdx > 0) {
      setActiveSlideIdx((i) => i - 1);
    } else if (activeGroupIdx! > 0) {
      const prevIdx = activeGroupIdx! - 1;
      setActiveGroupIdx(prevIdx);
      setActiveSlideIdx((stories[prevIdx]?.posts.length || 1) - 1);
    }
  }

  return (
    <>
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
        {stories.map((group, idx) => (
          <button
            key={group.foodSpot.id}
            type="button"
            onClick={() => {
              setActiveGroupIdx(idx);
              setActiveSlideIdx(0);
              setPaused(false);
            }}
            className="flex w-20 shrink-0 flex-col items-center gap-1.5 text-center cursor-pointer group"
          >
            <div
              className={cn(
                "relative h-16 w-16 rounded-full p-[2.5px] transition-transform group-hover:scale-105",
                group.viewed
                  ? "bg-line"
                  : "bg-gradient-to-tr from-grape via-pin to-turmeric"
              )}
            >
              <div className="h-full w-full overflow-hidden rounded-full border-2 border-paper bg-block">
                {group.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={group.coverImage}
                    alt={group.foodSpot.name}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-card px-1.5 py-0.5 font-mono text-[10px] font-bold text-grape border border-line shadow-xs">
                {group.posts.length}
              </span>
            </div>
            <span className="w-full truncate text-[11px] font-medium text-ink">
              {group.foodSpot.name}
            </span>
          </button>
        ))}
      </div>

      {/* Fullscreen Story Viewer */}
      {activeGroup && activeSlide && (
        <div
          role="dialog"
          aria-label={`${activeGroup.foodSpot.name} stories`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 text-white"
        >
          <div className="relative flex h-full w-full max-w-md flex-col justify-between overflow-hidden md:h-[90dvh] md:rounded-3xl bg-[#141016]">
            {/* Progress bars */}
            <div className="relative z-20 p-3 pt-4 space-y-2.5 bg-gradient-to-b from-black/75 to-transparent">
              <div className="flex gap-1">
                {activeGroup.posts.map((p, i) => (
                  <div
                    key={p.id}
                    className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden"
                  >
                    <div
                      className={cn(
                        "h-full bg-white transition-all duration-300",
                        i < activeSlideIdx
                          ? "w-full"
                          : i === activeSlideIdx
                            ? "w-full"
                            : "w-0"
                      )}
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <Link
                    href={`/spot/${activeGroup.foodSpot.slug}`}
                    className="block truncate text-sm font-bold text-white hover:underline"
                  >
                    {activeGroup.foodSpot.name}
                  </Link>
                  <p className="text-[11px] font-mono text-white/75">
                    {activeGroup.foodSpot.city} ·{" "}
                    {formatDistanceKm(activeGroup.distanceKm)}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPaused((p) => !p)}
                    aria-label={paused ? "Resume" : "Pause"}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                  >
                    {paused ? (
                      <Play className="h-4 w-4" />
                    ) : (
                      <Pause className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveGroupIdx(null)}
                    aria-label="Close story"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Media */}
            <div className="absolute inset-0 flex items-center justify-center">
              {activeSlide.mediaType === "VIDEO" ? (
                <video
                  src={activeSlide.mediaUrl || ""}
                  autoPlay
                  playsInline
                  controls
                  className="h-full w-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeSlide.mediaUrl || ""}
                  alt={activeSlide.dishName}
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            {/* Tap navigation */}
            <button
              type="button"
              aria-label="Previous story"
              onClick={goPrev}
              className="absolute left-2 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 hover:bg-black/65 cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="Next story"
              onClick={goNext}
              className="absolute right-2 top-1/2 z-20 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-black/40 hover:bg-black/65 cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            {/* Bottom info */}
            <div className="relative z-20 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-4 pt-12 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <VegBadge category={activeSlide.foodCategory} />
                  <h2 className="text-lg font-bold text-white">
                    {activeSlide.dishName}
                  </h2>
                </div>
                {activeSlide.priceInr && (
                  <span className="rounded-full bg-turmeric px-2.5 py-0.5 font-mono text-xs font-bold text-[#1E1724]">
                    {formatINR(activeSlide.priceInr)}
                  </span>
                )}
              </div>
              {activeSlide.specialty && (
                <p className="text-xs text-white/85">{activeSlide.specialty}</p>
              )}
              <div className="flex items-center justify-between pt-1">
                <span className="font-mono text-xs text-white/75">
                  by{" "}
                  {activeSlide.contributorUsername
                    ? `@${activeSlide.contributorUsername}`
                    : activeSlide.contributorName}
                </span>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeGroup.foodSpot.latitude},${activeGroup.foodSpot.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/25"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Directions
                  </a>
                  <Link
                    href={`/post/${activeSlide.id}`}
                    className="inline-flex items-center gap-1 rounded-full bg-grape px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    View Post
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
