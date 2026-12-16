"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import { Route, Plus, MapPin, ArrowUp, ArrowDown, Trash2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { toast } from "@/components/ui/Toast";

export default function TrailsPage() {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [city, setCity] = useState("Coimbatore");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [spotSearch, setSpotSearch] = useState("");
  const [stops, setStops] = useState<
    Array<{ foodSpotId: string; name: string; note: string }>
  >([]);

  const trailsQuery = useQuery({
    queryKey: ["trails"],
    queryFn: async () => {
      const res = await fetch("/api/trails");
      if (!res.ok) throw new Error();
      return res.json();
    },
  });

  const spotsQuery = useQuery({
    queryKey: ["trail-spot-search", spotSearch],
    enabled: createOpen,
    queryFn: async () => {
      const res = await fetch(`/api/spots?q=${encodeURIComponent(spotSearch)}`);
      return res.json();
    },
  });

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (stops.length < 2) {
      toast("Add at least 2 stops to create a trail.", "error");
      return;
    }
    const res = await fetch("/api/trails", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        city,
        description,
        isPublic,
        stops: stops.map((s) => ({
          foodSpotId: s.foodSpotId,
          note: s.note || null,
        })),
      }),
    });
    if (res.ok) {
      toast("Food trail created!", "success");
      setCreateOpen(false);
      setTitle("");
      setDescription("");
      setStops([]);
      qc.invalidateQueries({ queryKey: ["trails"] });
    } else {
      const d = await res.json();
      toast(d.error || "Could not create trail", "error");
    }
  }

  const trails: Array<{
    id: string;
    title: string;
    city: string;
    description?: string | null;
    saveCount: number;
    author: { name?: string; profile?: { username: string } };
    stops: Array<{ id: string; foodSpot: { name: string } }>;
  }> = trailsQuery.data?.trails ?? [];

  return (
    <AppShell currentUser={session?.user ?? null}>
      <div className="mx-auto max-w-4xl px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-ink">Food Trails</h1>
            <p className="text-xs text-muted">
              Ordered community food walks — dish by dish, stop by stop.
            </p>
          </div>
          {session?.user && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Trail
            </Button>
          )}
        </div>

        {trails.length === 0 ? (
          <EmptyState
            icon={<Route className="h-6 w-6" />}
            title="No food trails yet"
            description="Create an ordered food walk connecting your favorite dishes in a neighborhood."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {trails.map((trail) => (
              <Link
                key={trail.id}
                href={`/trail/${trail.id}`}
                className="rounded-2xl border border-line bg-card p-5 hover:border-pin space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] uppercase text-pin">
                      {trail.city} · {trail.stops.length} stops
                    </span>
                    <h2 className="text-lg font-bold text-ink mt-0.5">
                      {trail.title}
                    </h2>
                  </div>
                  <span className="rounded-full bg-pin-soft px-2.5 py-0.5 font-mono text-xs text-grape">
                    {trail.saveCount} saves
                  </span>
                </div>
                {trail.description && (
                  <p className="text-xs text-muted line-clamp-2">
                    {trail.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 text-xs text-ink/80">
                  {trail.stops.map((s, i) => (
                    <span key={s.id} className="inline-flex items-center gap-1">
                      <span className="font-mono text-[10px] text-turmeric font-bold">
                        {i + 1}.
                      </span>
                      {s.foodSpot.name}
                      {i < trail.stops.length - 1 ? " →" : ""}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        )}

        <Dialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          title="Create a Food Trail"
        >
          <form onSubmit={handleCreate} className="space-y-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Trail title (e.g. Mylapore Morning Walk)"
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Trail notes..."
              className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-sm"
            />

            <div className="space-y-2">
              <p className="font-mono text-[11px] uppercase text-muted">
                Add Stops ({stops.length})
              </p>
              <input
                type="search"
                value={spotSearch}
                onChange={(e) => setSpotSearch(e.target.value)}
                placeholder="Search food spots to add..."
                className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs"
              />
              <div className="max-h-32 overflow-y-auto space-y-1">
                {spotsQuery.data?.spots?.map(
                  (s: { id: string; name: string; city: string }) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setStops((prev) => [
                          ...prev,
                          { foodSpotId: s.id, name: s.name, note: "" },
                        ])
                      }
                      className="flex w-full items-center gap-2 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-left text-xs hover:border-pin cursor-pointer"
                    >
                      <MapPin className="h-3.5 w-3.5 text-pin" />
                      <span className="truncate font-medium">{s.name}</span>
                      <span className="text-muted ml-auto">{s.city}</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {stops.length > 0 && (
              <div className="space-y-2">
                {stops.map((st, idx) => (
                  <div
                    key={`${st.foodSpotId}-${idx}`}
                    className="flex items-center gap-2 rounded-xl border border-line bg-paper p-2 text-xs"
                  >
                    <span className="font-mono font-bold text-grape">
                      {idx + 1}.
                    </span>
                    <span className="flex-1 truncate font-semibold">
                      {st.name}
                    </span>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...stops];
                          [next[idx - 1], next[idx]] = [
                            next[idx]!,
                            next[idx - 1]!,
                          ];
                          setStops(next);
                        }}
                        className="p-1 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {idx < stops.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...stops];
                          [next[idx + 1], next[idx]] = [
                            next[idx]!,
                            next[idx + 1]!,
                          ];
                          setStops(next);
                        }}
                        className="p-1 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setStops((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1 text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              Publish trail publicly
            </label>

            <Button type="submit" className="w-full">
              Save Food Trail
            </Button>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}
