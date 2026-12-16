import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serverEnv } from "@/lib/env";
import { AppShell } from "@/components/layout/AppShell";
import { PostCard } from "@/components/feed/PostCard";
import { CommentsSection } from "@/components/post/CommentsSection";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = await prisma.post.findFirst({
    where: { id, deletedAt: null, moderationStatus: "APPROVED" },
    include: { dish: true, foodSpot: true },
  });

  if (!post) return { title: "Post not found" };

  const title = `${post.dish.name} at ${post.foodSpot.name}`;
  const description =
    post.specialty ||
    post.thoughts ||
    `Community dish recommendation in ${post.foodSpot.city} on KraveMap.`;
  const ogImage = `${serverEnv.NEXT_PUBLIC_APP_URL}/api/posts/${post.id}/card?format=og`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: ogImage, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const userId = session?.user?.id;

  const post = await prisma.post.findFirst({
    where: { id, deletedAt: null, moderationStatus: "APPROVED" },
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
      ...(userId
        ? {
            kraves: { where: { userId }, select: { id: true } },
            savedItems: { where: { userId }, select: { id: true } },
          }
        : {}),
    },
  });

  if (!post) notFound();

  const formatted = {
    ...post,
    viewerHasKraved:
      "kraves" in post && Array.isArray(post.kraves)
        ? post.kraves.length > 0
        : false,
    viewerHasSaved:
      "savedItems" in post && Array.isArray(post.savedItems)
        ? post.savedItems.length > 0
        : false,
  };

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-2xl px-4 py-5 space-y-5">
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to feed
        </Link>

        <PostCard
          post={formatted}
          isAuthenticated={Boolean(session?.user)}
          showFullDetails
        />

        <CommentsSection
          postId={post.id}
          isAuthenticated={Boolean(session?.user)}
        />
      </div>
    </AppShell>
  );
}
