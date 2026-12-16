import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin, Navigation } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AppShell } from "@/components/layout/AppShell";
import { TrailActions } from "@/components/trails/TrailActions";
import { formatDistanceKm } from "@/lib/utils";

export default async function TrailDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  const userId = session?.user?.id;

  const trail = await prisma.foodTrail.findUnique({
    where: { id },
    include: {
      author: {
        select: {
          name: true,
          profile: { select: { username: true, displayName: true } },
        },
      },
      stops: {
        orderBy: { sortOrder: "asc" },
        include: {
          foodSpot: true,
          dish: true,
        },
      },
    },
  });

  if (!trail || (!trail.isPublic && trail.authorId !== userId)) {
    notFound();
  }

  const saved = userId
    ? await prisma.savedTrail.findUnique({
        where: { userId_trailId: { userId, trailId: trail.id } },
      })
    : null;

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-3xl px-4 py-6 space-y-6">
        <div className="rounded-3xl border border-line bg-card p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="font-mono text-xs uppercase text-pin">
                {trail.city} · {trail.stops.length} stops
              </span>
              <h1 className="text-2xl font-bold text-ink mt-1">
                {trail.title}
              </h1>
              <p className="font-mono text-xs text-muted mt-1">
                Curated by{" "}
                {trail.author.profile?.username
                  ? `@${trail.author.profile.username}`
                  : trail.author.name}
              </p>
            </div>
            <TrailActions
              trailId={trail.id}
              initialSaved={Boolean(saved)}
              isAuthenticated={Boolean(userId)}
            />
          </div>
          {trail.description && (
            <p className="text-sm text-ink/90">{trail.description}</p>
          )}
        </div>

        {/* Ordered Stops */}
        <div className="space-y-3">
          {trail.stops.map((stop, idx) => (
            <div key={stop.id} className="space-y-2">
              {stop.approxDistanceFromPrevKm != null && (
                <div className="ml-6 border-l-2 border-dashed border-pin/40 pl-4 py-1 font-mono text-[11px] text-muted">
                  ~{formatDistanceKm(stop.approxDistanceFromPrevKm)} straight-line
                  from previous stop
                </div>
              )}
              <div className="flex items-start justify-between gap-4 rounded-2xl border border-line bg-card p-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-grape font-mono text-xs font-bold text-paper">
                    {idx + 1}
                  </span>
                  <div>
                    <Link
                      href={`/spot/${stop.foodSpot.slug}`}
                      className="font-bold text-base text-ink hover:text-grape"
                    >
                      {stop.foodSpot.name}
                    </Link>
                    {stop.dish && (
                      <p className="text-sm font-medium text-pin">
                        Dish:{" "}
                        <Link
                          href={`/dish/${stop.dish.id}`}
                          className="hover:underline"
                        >
                          {stop.dish.name}
                        </Link>
                      </p>
                    )}
                    <p className="flex items-center gap-1 text-xs text-muted mt-0.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {stop.foodSpot.address}
                    </p>
                    {stop.note && (
                      <p className="mt-1.5 text-xs text-ink/85 italic">
                        &ldquo;{stop.note}&rdquo;
                      </p>
                    )}
                  </div>
                </div>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${stop.foodSpot.latitude},${stop.foodSpot.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 font-mono text-xs hover:border-pin shrink-0"
                >
                  <Navigation className="h-3.5 w-3.5 text-pin" />
                  Go
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
