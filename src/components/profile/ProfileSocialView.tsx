"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Flame, MessageCircle, Grid3X3, Trophy, HeartHandshake, Bookmark } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { PostCard, type FeedPostItem } from "@/components/feed/PostCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { cn, formatRelativeTime } from "@/lib/utils";

interface PersonSummary {
  id: string;
  name?: string | null;
  image?: string | null;
  profile?: {
    username: string;
    displayName: string;
    avatarUrl?: string | null;
  } | null;
}

interface CommentHistoryItem {
  id: string;
  body: string;
  createdAt: string;
  post: {
    id: string;
    dish: { name: string };
    foodSpot: { name: string };
  };
}

interface KraveFanItem {
  user: PersonSummary;
  kraveCount: number;
}

export function ProfileSocialView({
  username,
  posts,
  followerCount,
  followingCount,
  exploredSpotsCount,
  isAuthenticated,
}: {
  username: string;
  posts: FeedPostItem[];
  followerCount: number;
  followingCount: number;
  exploredSpotsCount: number;
  isAuthenticated: boolean;
}) {
  const [activeTab, setActiveTab] = useState<"posts" | "likes" | "comments">(
    "posts"
  );
  const [listModal, setListModal] = useState<
    "followers" | "following" | "fans" | null
  >(null);

  const connectionsQuery = useQuery<{
    followers: PersonSummary[];
    following: PersonSummary[];
    kravedPosts: FeedPostItem[];
    commentsHistory: CommentHistoryItem[];
    totalKravesReceived: number;
    highestKravedPost: {
      id: string;
      kraveCount: number;
      dish: { name: string };
      foodSpot: { name: string };
    } | null;
    kraveFans: KraveFanItem[];
  }>({
    queryKey: ["profile-connections", username],
    queryFn: async () => {
      const res = await fetch(`/api/users/${username}/connections`);
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const totalKraves = connectionsQuery.data?.totalKravesReceived ?? 0;
  const topPost = connectionsQuery.data?.highestKravedPost ?? null;
  const kraveFans = connectionsQuery.data?.kraveFans ?? [];

  const modalPeople =
    listModal === "followers"
      ? connectionsQuery.data?.followers ?? []
      : listModal === "following"
        ? connectionsQuery.data?.following ?? []
        : [];

  return (
    <div className="space-y-5">
      {/* Clickable Stats Row */}
      <div className="flex flex-wrap gap-4 border-t border-line pt-3 font-mono text-xs">
        <span>
          <strong className="text-ink">{posts.length}</strong>{" "}
          <span className="text-muted">posts</span>
        </span>
        <span>
          <strong className="text-ink">{exploredSpotsCount}</strong>{" "}
          <span className="text-muted">spots</span>
        </span>
        <span>
          <strong className="text-ink">{totalKraves}</strong>{" "}
          <span className="text-muted">kraves received</span>
        </span>
        <button
          type="button"
          onClick={() => setListModal("followers")}
          className="hover:text-grape cursor-pointer"
        >
          <strong className="text-ink">{followerCount}</strong>{" "}
          <span className="text-muted underline decoration-dotted">
            followers
          </span>
        </button>
        <button
          type="button"
          onClick={() => setListModal("following")}
          className="hover:text-grape cursor-pointer"
        >
          <strong className="text-ink">{followingCount}</strong>{" "}
          <span className="text-muted underline decoration-dotted">
            following
          </span>
        </button>
        <button
          type="button"
          onClick={() => setListModal("fans")}
          className="inline-flex items-center gap-1 hover:text-grape cursor-pointer"
        >
          <HeartHandshake className="h-3.5 w-3.5 text-pin" />
          <strong className="text-ink">{kraveFans.length}</strong>{" "}
          <span className="text-muted underline decoration-dotted">
            krave fans
          </span>
        </button>
      </div>

      {/* Highest Kraved Dish Highlight */}
      {topPost && topPost.kraveCount > 0 && (
        <Link
          href={`/post/${topPost.id}`}
          className="flex items-center justify-between gap-3 rounded-2xl border border-turmeric/40 bg-turmeric/10 px-4 py-3 hover:border-turmeric"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Trophy className="h-5 w-5 shrink-0 text-turmeric" />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase text-muted">
                Highest Kraved Dish
              </p>
              <p className="truncate text-sm font-bold text-ink">
                {topPost.dish.name} · {topPost.foodSpot.name}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-turmeric px-2.5 py-0.5 font-mono text-xs font-bold text-[#18181B]">
            {topPost.kraveCount} kraves
          </span>
        </Link>
      )}

      {/* Profile Activity Tabs */}
      <div className="flex gap-1 border-b border-line pb-2 overflow-x-auto no-scrollbar">
        {(
          [
            { id: "posts", label: "Dishes", icon: Grid3X3 },
            { id: "likes", label: "Likes (Kraved)", icon: Flame },
            { id: "comments", label: "Comments History", icon: MessageCircle },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                activeTab === t.id
                  ? "bg-grape text-paper"
                  : "text-muted hover:bg-block hover:text-ink"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
        <Link
          href="/saved"
          className="md:hidden inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-grape bg-pin-soft"
        >
          <Bookmark className="h-3.5 w-3.5" />
          KraveList
        </Link>
      </div>

      {/* Tab Panels */}
      {activeTab === "posts" && (
        <div className="space-y-5 max-w-2xl">
          {posts.length === 0 ? (
            <EmptyState
              title="No dish recommendations yet"
              description="Dishes shared by this explorer will appear here."
            />
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isAuthenticated={isAuthenticated}
              />
            ))
          )}
        </div>
      )}

      {activeTab === "likes" && (
        <div className="space-y-5 max-w-2xl">
          {(connectionsQuery.data?.kravedPosts ?? []).length === 0 ? (
            <EmptyState
              icon={<Flame className="h-6 w-6" />}
              title="No liked dishes yet"
              description="Dishes kraved by this explorer will appear here."
            />
          ) : (
            connectionsQuery.data!.kravedPosts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isAuthenticated={isAuthenticated}
              />
            ))
          )}
        </div>
      )}

      {activeTab === "comments" && (
        <div className="space-y-3 max-w-2xl">
          {(connectionsQuery.data?.commentsHistory ?? []).length === 0 ? (
            <EmptyState
              icon={<MessageCircle className="h-6 w-6" />}
              title="No comments yet"
              description="Comments and replies left on dishes will appear here."
            />
          ) : (
            connectionsQuery.data!.commentsHistory.map((c) => (
              <Link
                key={c.id}
                href={`/post/${c.post.id}#comments`}
                className="block rounded-2xl border border-line bg-card p-4 hover:border-pin space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-grape truncate">
                    {c.post.dish.name} · {c.post.foodSpot.name}
                  </span>
                  <span className="font-mono text-[11px] text-muted shrink-0">
                    {formatRelativeTime(c.createdAt)}
                  </span>
                </div>
                <p className="text-sm text-ink">{c.body}</p>
              </Link>
            ))
          )}
        </div>
      )}

      {/* Followers / Following / Krave Fans Modal */}
      <Dialog
        open={listModal !== null}
        onClose={() => setListModal(null)}
        title={
          listModal === "followers"
            ? "Followers"
            : listModal === "following"
              ? "Following"
              : "Krave Fans"
        }
      >
        <div className="space-y-2">
          {listModal === "fans" ? (
            kraveFans.length === 0 ? (
              <p className="text-sm text-muted py-4 text-center">
                No krave fans yet — post dishes to earn kraves!
              </p>
            ) : (
              kraveFans.map(({ user: person, kraveCount }) => {
                const handle = person.profile?.username;
                const name =
                  person.profile?.displayName || person.name || "Explorer";
                const avatar = person.profile?.avatarUrl || person.image;
                return (
                  <Link
                    key={person.id}
                    href={handle ? `/u/${handle}` : "#"}
                    onClick={() => setListModal(null)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper p-3 hover:border-pin"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-10 w-10 rounded-full bg-pin-soft text-grape flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                        {avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={avatar}
                            alt={name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          name[0]?.toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">
                          {name}
                        </p>
                        {handle && (
                          <p className="truncate font-mono text-xs text-muted">
                            @{handle}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-pin-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-grape">
                      {kraveCount} kraves
                    </span>
                  </Link>
                );
              })
            )
          ) : modalPeople.length === 0 ? (
            <p className="text-sm text-muted py-4 text-center">
              {listModal === "followers"
                ? "No followers yet."
                : "Not following anyone yet."}
            </p>
          ) : (
            modalPeople.map((person) => {
              const handle = person.profile?.username;
              const name =
                person.profile?.displayName || person.name || "Explorer";
              const avatar = person.profile?.avatarUrl || person.image;
              return (
                <Link
                  key={person.id}
                  href={handle ? `/u/${handle}` : "#"}
                  onClick={() => setListModal(null)}
                  className="flex items-center gap-3 rounded-xl border border-line bg-paper p-3 hover:border-pin"
                >
                  <div className="h-10 w-10 rounded-full bg-pin-soft text-grape flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                    {avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={avatar}
                        alt={name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      name[0]?.toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {name}
                    </p>
                    {handle && (
                      <p className="truncate font-mono text-xs text-muted">
                        @{handle}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </Dialog>
    </div>
  );
}
