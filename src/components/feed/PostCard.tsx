"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Flame,
  MessageCircle,
  Bookmark,
  Share2,
  Navigation,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Flag,
  Download,
  Copy,
  Volume2,
} from "lucide-react";
import { VegBadge } from "@/components/brand/VegBadge";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import {
  cn,
  formatDistanceKm,
  formatINR,
  formatRelativeTime,
} from "@/lib/utils";

export interface FeedPostItem {
  id: string;
  foodCategory: string;
  dishDescription?: string | null;
  thoughts?: string | null;
  specialty?: string | null;
  priceInr?: number | null;
  voiceNoteUrl?: string | null;
  voiceNoteDurationSec?: number | null;
  voiceNoteLanguage?: string | null;
  kraveCount: number;
  commentCount: number;
  saveCount: number;
  isHiddenGem?: boolean;
  isDemo?: boolean;
  distanceKm?: number;
  createdAt: string | Date;
  viewerHasKraved?: boolean;
  viewerHasSaved?: boolean;
  author: {
    id: string;
    name?: string | null;
    image?: string | null;
    profile?: {
      username: string;
      displayName: string;
      avatarUrl?: string | null;
    } | null;
  };
  foodSpot: {
    id: string;
    name: string;
    slug: string;
    address?: string;
    locality?: string | null;
    city: string;
    latitude: number;
    longitude: number;
  };
  dish: {
    id: string;
    name: string;
    contributorCount?: number;
  };
  media: Array<{
    id: string;
    type: "IMAGE" | "VIDEO";
    url: string;
    thumbnailUrl?: string | null;
  }>;
  tags?: Array<{
    tag: { id: string; slug: string; label: string };
  }>;
}

export function PostCard({
  post,
  isAuthenticated,
  showFullDetails = false,
}: {
  post: FeedPostItem;
  isAuthenticated: boolean;
  showFullDetails?: boolean;
}) {
  const [kraved, setKraved] = useState(Boolean(post.viewerHasKraved));
  const [kraveCount, setKraveCount] = useState(post.kraveCount);
  const [saved, setSaved] = useState(Boolean(post.viewerHasSaved));
  const [mediaIdx, setMediaIdx] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("MISLEADING_RECOMMENDATION");
  const [reportDetails, setReportDetails] = useState("");
  const [cardFormat, setCardFormat] = useState<"og" | "portrait" | "story">("og");
  const [cardLoading, setCardLoading] = useState(true);
  const [downloadingCard, setDownloadingCard] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  const authorUsername = post.author.profile?.username;
  const authorName =
    post.author.profile?.displayName || post.author.name || "Explorer";
  const avatar = post.author.profile?.avatarUrl || post.author.image;
  const priceText = formatINR(post.priceInr);
  const currentMedia = post.media[mediaIdx] ?? post.media[0];
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${post.foodSpot.latitude},${post.foodSpot.longitude}`;

  async function toggleKrave() {
    if (!isAuthenticated) {
      toast("Sign in with Google to Krave dishes.", "info");
      return;
    }
    const prev = kraved;
    setKraved(!prev);
    setKraveCount((c) => (prev ? Math.max(0, c - 1) : c + 1));

    try {
      const res = await fetch(`/api/posts/${post.id}/krave`, {
        method: "POST",
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setKraved(data.kraved);
      setKraveCount(data.kraveCount);
    } catch {
      setKraved(prev);
      setKraveCount(post.kraveCount);
      toast("Could not update Krave. Rolled back.", "error");
    }
  }

  async function toggleSave() {
    if (!isAuthenticated) {
      toast("Sign in with Google to save dishes to your KraveList.", "info");
      return;
    }
    const prev = saved;
    setSaved(!prev);
    try {
      const res = await fetch(`/api/posts/${post.id}/save`, { method: "POST" });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSaved(data.saved);
      toast(data.saved ? "Saved to KraveList" : "Removed from KraveList", "success");
    } catch {
      setSaved(prev);
      toast("Could not update saved dish.", "error");
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      toast("Sign in to submit a report.", "info");
      return;
    }
    const res = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType: "POST",
        targetId: post.id,
        reason: reportReason,
        details: reportDetails,
      }),
    });
    if (res.ok) {
      toast("Report submitted to community moderators.", "success");
      setReportOpen(false);
      setReportDetails("");
    } else {
      toast("Could not submit report.", "error");
    }
  }

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/post/${post.id}`
      : `/post/${post.id}`;

  async function handleNativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${post.dish.name} at ${post.foodSpot.name}`,
          text: post.specialty || `Discovered on KraveMap`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }
    await navigator.clipboard?.writeText(shareUrl);
    toast("Post link copied!", "success");
  }

  return (
    <article className="rounded-2xl border border-line bg-card shadow-[var(--shadow-sm)] overflow-hidden">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={authorUsername ? `/u/${authorUsername}` : "#"}
            className="h-8 w-8 rounded-full bg-pin-soft text-grape flex items-center justify-center font-bold text-xs overflow-hidden shrink-0"
          >
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatar}
                alt={authorName}
                className="h-full w-full object-cover"
              />
            ) : (
              authorName[0]?.toUpperCase()
            )}
          </Link>
          <div className="flex items-center gap-1.5 min-w-0">
            <Link
              href={authorUsername ? `/u/${authorUsername}` : "#"}
              className="truncate text-sm font-semibold text-ink hover:underline"
            >
              {authorUsername ? `@${authorUsername}` : authorName}
            </Link>
            <span className="text-xs text-muted">·</span>
            <time className="font-mono text-[11px] text-muted shrink-0">
              {formatRelativeTime(post.createdAt)}
            </time>
            {post.isDemo && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                Demo
              </Badge>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setReportOpen(true)}
          aria-label="More options and report"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-block hover:text-ink cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* Media Carousel with Top-Right Restaurant Badge */}
      {currentMedia && (
        <div className="relative aspect-[4/3] w-full bg-block overflow-hidden">
          {currentMedia.type === "VIDEO" ? (
            <video
              src={currentMedia.url}
              poster={currentMedia.thumbnailUrl || undefined}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : (
            <Link href={`/post/${post.id}`} className="relative block h-full w-full">
              {!imgLoaded && (
                <div className="absolute inset-0 animate-pulse bg-block" />
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentMedia.url}
                alt={post.dish.name}
                loading="lazy"
                onLoad={() => setImgLoaded(true)}
                onError={() => setImgLoaded(true)}
                className={cn(
                  "h-full w-full object-cover transition-opacity duration-300",
                  imgLoaded ? "opacity-100" : "opacity-0"
                )}
              />
            </Link>
          )}

          {/* Restaurant / FoodSpot Badge on Image Top-Right */}
          <Link
            href={`/spot/${post.foodSpot.slug}`}
            className="absolute top-2.5 right-2.5 z-10 inline-flex max-w-[75%] items-center gap-1.5 rounded-full bg-black/65 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm hover:bg-black/80"
          >
            <span className="truncate">{post.foodSpot.name}</span>
            {post.distanceKm != null && (
              <span className="font-mono text-[10px] text-white/80 shrink-0">
                · {formatDistanceKm(post.distanceKm)}
              </span>
            )}
          </Link>

          {post.media.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous media"
                onClick={() =>
                  setMediaIdx((i) => (i - 1 + post.media.length) % post.media.length)
                }
                className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next media"
                onClick={() => setMediaIdx((i) => (i + 1) % post.media.length)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white hover:bg-black/75 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1.5 rounded-full bg-black/45 px-2.5 py-1">
                {post.media.map((m, i) => (
                  <span
                    key={m.id}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      i === mediaIdx ? "bg-white" : "bg-white/40"
                    )}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleKrave}
            aria-pressed={kraved}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold transition-colors cursor-pointer",
              kraved
                ? "bg-pin-soft text-grape"
                : "text-ink hover:bg-block"
            )}
          >
            <Flame
              className={cn(
                "h-5 w-5",
                kraved ? "fill-turmeric text-turmeric" : ""
              )}
            />
            <span>{kraveCount}</span>
          </button>

          <Link
            href={`/post/${post.id}#comments`}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-ink hover:bg-block"
          >
            <MessageCircle className="h-5 w-5" />
            <span>{post.commentCount}</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setCardLoading(true);
              setShareOpen(true);
            }}
            aria-label="Share KraveCard"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-ink hover:bg-block cursor-pointer"
          >
            <Share2 className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-1">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 font-mono text-xs text-muted hover:bg-block hover:text-ink"
            title="Get directions in Google Maps"
          >
            <Navigation className="h-3.5 w-3.5 text-pin" />
            <span className="hidden sm:inline">Directions</span>
          </a>
          <button
            type="button"
            onClick={toggleSave}
            aria-pressed={saved}
            aria-label={saved ? "Unsave dish" : "Save dish"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-block cursor-pointer"
          >
            <Bookmark
              className={cn(
                "h-5 w-5",
                saved ? "fill-grape text-grape" : "text-ink"
              )}
            />
          </button>
        </div>
      </div>

      {/* Dish & Thoughts Body (clickable to view full post & comments) */}
      <Link href={`/post/${post.id}`} className="block px-3.5 pb-3.5 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-2 min-w-0">
            <VegBadge category={post.foodCategory} />
            <h3 className="truncate text-base font-bold text-ink hover:text-grape transition-colors">
              {post.dish.name}
            </h3>
          </div>
          {priceText && (
            <span
              className="rounded-full bg-turmeric/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-ink shrink-0"
              title="Community-reported price (may vary)"
            >
              {priceText}
            </span>
          )}
        </div>

        {/* Inline Vibe Tag + '-' + Specialty / Thoughts */}
        {(post.tags?.length || post.specialty || post.thoughts) && (
          <p
            className={cn(
              "text-sm text-ink/90 leading-snug",
              !showFullDetails && "line-clamp-2"
            )}
          >
            {post.tags && post.tags.length > 0 && (
              <span className="inline-flex flex-wrap items-center gap-1 mr-1.5 align-middle">
                {post.tags.map(({ tag }) => (
                  <Badge
                    key={tag.id}
                    variant={tag.slug === "hidden-gem" ? "turmeric" : "pin"}
                    className="py-0 px-2 text-[10px]"
                  >
                    {tag.label}
                  </Badge>
                ))}
                {(post.specialty || post.thoughts) && (
                  <span className="text-muted font-bold">-</span>
                )}
              </span>
            )}
            {post.specialty && (
              <span className="font-medium text-grape">
                {post.specialty}
                {post.thoughts ? " · " : ""}
              </span>
            )}
            {post.thoughts && <span>{post.thoughts}</span>}
          </p>
        )}
      </Link>

      {/* Voice note player */}
      {post.voiceNoteUrl && (
        <div className="px-3.5 pb-3.5">
          <div className="flex items-center gap-2.5 rounded-xl border border-line bg-paper px-3 py-2">
            <Volume2 className="h-4 w-4 shrink-0 text-pin" />
            <audio
              controls
              preload="none"
              src={post.voiceNoteUrl}
              className="h-8 w-full"
            />
            {post.voiceNoteLanguage && (
              <span className="font-mono text-[10px] uppercase text-muted shrink-0">
                {post.voiceNoteLanguage}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Shareable KraveCard Dialog */}
      <Dialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share KraveCard"
        description="Download a branded card or share this dish link."
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(["og", "portrait", "story"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => {
                  if (fmt !== cardFormat) {
                    setCardLoading(true);
                    setCardFormat(fmt);
                  }
                }}
                className={cn(
                  "rounded-full px-3 py-1 font-mono text-xs cursor-pointer",
                  cardFormat === fmt
                    ? "bg-grape text-paper"
                    : "border border-line bg-paper text-ink"
                )}
              >
                {fmt === "og"
                  ? "Landscape (1200×630)"
                  : fmt === "portrait"
                    ? "Portrait (4:5)"
                    : "Story (9:16)"}
              </button>
            ))}
          </div>

          <div className="relative min-h-[180px] overflow-hidden rounded-xl border border-line bg-paper flex items-center justify-center">
            {cardLoading && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-paper/90">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-grape border-t-transparent" />
                <span className="font-mono text-xs text-muted">
                  Generating KraveCard…
                </span>
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={cardFormat}
              src={`/api/posts/${post.id}/card?format=${cardFormat}`}
              alt="KraveCard preview"
              onLoad={() => setCardLoading(false)}
              onError={() => setCardLoading(false)}
              className={cn(
                "w-full h-auto max-h-72 object-contain mx-auto transition-opacity",
                cardLoading ? "opacity-0" : "opacity-100"
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              disabled={downloadingCard || cardLoading}
              onClick={async () => {
                setDownloadingCard(true);
                try {
                  const res = await fetch(
                    `/api/posts/${post.id}/card?format=${cardFormat}`
                  );
                  if (!res.ok) throw new Error();
                  const blob = await res.blob();
                  const blobUrl = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = blobUrl;
                  a.download = `kravecard-${post.id}-${cardFormat}.png`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(blobUrl);
                  toast("KraveCard downloaded!", "success");
                } catch {
                  toast("Could not download KraveCard PNG", "error");
                } finally {
                  setDownloadingCard(false);
                }
              }}
            >
              <Download className="h-4 w-4" />
              {downloadingCard ? "Downloading…" : "Download PNG"}
            </Button>
            <Button variant="secondary" onClick={handleNativeShare}>
              <Copy className="h-4 w-4" />
              Share / Copy Link
            </Button>
          </div>
          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
              `Check out ${post.dish.name} at ${post.foodSpot.name} on KraveMap: ${shareUrl}`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center rounded-xl border border-line py-2.5 text-xs font-semibold text-ink hover:bg-block"
          >
            Share on WhatsApp
          </a>
        </div>
      </Dialog>

      {/* Report Dialog */}
      <Dialog
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report Content"
        description="Help keep KraveMap community recommendations accurate and safe."
      >
        <form onSubmit={submitReport} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase text-muted mb-1">
              Reason
            </label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl border border-line bg-paper px-3 py-2.5 text-sm"
            >
              <option value="MISLEADING_RECOMMENDATION">Misleading recommendation</option>
              <option value="INCORRECT_SPOT_INFO">Incorrect food spot info</option>
              <option value="DUPLICATE_SPOT">Duplicate food spot</option>
              <option value="SPAM">Spam or promotional</option>
              <option value="INAPPROPRIATE_MEDIA">Inappropriate media</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-muted mb-1">
              Details (optional)
            </label>
            <textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Tell moderators what needs attention..."
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger">
              <Flag className="h-4 w-4" />
              Submit Report
            </Button>
          </div>
        </form>
      </Dialog>
    </article>
  );
}
