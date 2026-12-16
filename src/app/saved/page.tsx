"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Bookmark, CheckCircle2, Lock, Globe, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { VegBadge } from "@/components/brand/VegBadge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toast";

export default function SavedKraveListPage() {
  const { data: session, status } = useSession();
  const qc = useQueryClient();
  const [cityFilter, setCityFilter] = useState("ALL");
  const [newOpen, setNewOpen] = useState(false);
  const [colName, setColName] = useState("");
  const [colPublic, setColPublic] = useState(false);

  const query = useQuery({
    queryKey: ["kravelist"],
    enabled: Boolean(session?.user),
    queryFn: async () => {
      const res = await fetch("/api/collections");
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  async function createCollection(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/collections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: colName, isPublic: colPublic }),
    });
    if (res.ok) {
      setColName("");
      setNewOpen(false);
      qc.invalidateQueries({ queryKey: ["kravelist"] });
      toast("Collection created!", "success");
    } else {
      toast("Could not create collection", "error");
    }
  }

  if (status === "unauthenticated") {
    return (
      <AppShell currentUser={null}>
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-4">
          <h1 className="text-2xl font-bold text-ink">Your KraveList</h1>
          <p className="text-sm text-muted">
            Sign in with Google to save dishes you want to try and track what
            you&apos;ve already tasted.
          </p>
          <Link href="/login">
            <Button size="lg">Continue with Google</Button>
          </Link>
        </div>
      </AppShell>
    );
  }

  const savedDishes: Array<{
    id: string;
    dishId: string;
    dish: {
      id: string;
      name: string;
      foodCategory: string;
      foodSpot: { name: string; slug: string; city: string };
    };
  }> = query.data?.savedDishes ?? [];
  const triedSet = new Set<string>(query.data?.triedDishIds ?? []);
  const collections: Array<{
    id: string;
    name: string;
    isPublic: boolean;
    _count: { items: number };
  }> = query.data?.collections ?? [];

  const cities = Array.from(
    new Set(savedDishes.map((s) => s.dish.foodSpot.city))
  );
  const filtered =
    cityFilter === "ALL"
      ? savedDishes
      : savedDishes.filter((s) => s.dish.foodSpot.city === cityFilter);

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ink">KraveList</h1>
            <p className="text-xs text-muted">
              Saved dishes to try — private by default.
            </p>
          </div>
          <Button size="sm" onClick={() => setNewOpen(true)}>
            <Plus className="h-4 w-4" />
            New Collection
          </Button>
        </div>

        {/* Named Collections */}
        {collections.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {collections.map((c) => (
              <div
                key={c.id}
                className="rounded-2xl border border-line bg-card p-4 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm text-ink">{c.name}</h2>
                  {c.isPublic ? (
                    <Globe className="h-3.5 w-3.5 text-pin" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-muted" />
                  )}
                </div>
                <p className="font-mono text-xs text-muted">
                  {c._count.items} dishes · {c.isPublic ? "Public" : "Private"}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* City filter */}
        {cities.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {["ALL", ...cities].map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                  cityFilter === city
                    ? "bg-grape text-paper"
                    : "border border-line bg-card text-ink"
                }`}
              >
                {city === "ALL" ? "All Cities" : city}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-6 w-6" />}
            title="No saved dishes yet"
            description="Tap the bookmark icon on any dish in the feed to build your food wishlist."
            action={
              <Link href="/home">
                <Button size="sm">Browse Dishes</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map((item) => {
              const tried = triedSet.has(item.dishId);
              return (
                <Link
                  key={item.id}
                  href={`/dish/${item.dish.id}`}
                  className="flex items-center justify-between rounded-2xl border border-line bg-card p-4 hover:border-pin"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <VegBadge category={item.dish.foodCategory} />
                      <h3 className="truncate font-bold text-sm text-ink">
                        {item.dish.name}
                      </h3>
                    </div>
                    <p className="truncate text-xs text-muted mt-0.5">
                      {item.dish.foodSpot.name} · {item.dish.foodSpot.city}
                    </p>
                  </div>
                  {tried && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-turmeric/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink shrink-0">
                      <CheckCircle2 className="h-3 w-3 text-turmeric" />
                      Tried
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        <Dialog
          open={newOpen}
          onClose={() => setNewOpen(false)}
          title="New KraveList Collection"
        >
          <form onSubmit={createCollection} className="space-y-4">
            <input
              type="text"
              required
              value={colName}
              onChange={(e) => setColName(e.target.value)}
              placeholder="e.g. Weekend Madurai Trip"
              className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm"
            />
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={colPublic}
                onChange={(e) => setColPublic(e.target.checked)}
              />
              Allow public link sharing
            </label>
            <Button type="submit" className="w-full">
              Create Collection
            </Button>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}
