"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { safeFetchJson } from "@/lib/safe-fetch";
import { List, Map as MapIcon, Navigation, RefreshCw, Users } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { LocationPicker } from "@/components/location/LocationPicker";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { VegBadge } from "@/components/brand/VegBadge";
import { useLocationStore } from "@/lib/location-store";
import { cn, formatDistanceKm, formatINR } from "@/lib/utils";

interface MapSpotItem {
  id: string;
  name: string;
  slug: string;
  placeCategory: string;
  address: string;
  locality?: string | null;
  city: string;
  latitude: number;
  longitude: number;
  distanceKm: number;
  contributorCount: number;
  topDishes: Array<{
    id: string;
    name: string;
    foodCategory: string;
    kraveCount: number;
    latestPriceInr: number | null;
  }>;
  photos: string[];
}

export function MapDiscoveryClient({
  currentUser,
  mapStyleUrl,
}: {
  currentUser: {
    id: string;
    username?: string | null;
    name?: string | null;
    image?: string | null;
    role?: string;
  } | null;
  mapStyleUrl: string;
}) {
  const { activeLocation, radiusKm, setActiveLocation } = useLocationStore();
  const [diet, setDiet] = useState("ALL");
  const [viewMode, setViewMode] = useState<"map" | "list">("map");
  const [selectedSpot, setSelectedSpot] = useState<MapSpotItem | null>(null);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const spotsQuery = useQuery<{ spots: MapSpotItem[] }>({
    queryKey: ["map-spots", activeLocation.lat, activeLocation.lng, radiusKm, diet],
    queryFn: async () => {
      const params = new URLSearchParams({
        lat: String(activeLocation.lat),
        lng: String(activeLocation.lng),
        radiusKm: String(radiusKm),
        diet,
      });
      return safeFetchJson<{ spots: MapSpotItem[] }>(
        `/api/map/spots?${params.toString()}`
      );
    },
    placeholderData: keepPreviousData,
  });

  const spots = React.useMemo(
    () => spotsQuery.data?.spots ?? [],
    [spotsQuery.data?.spots]
  );

  // Initialize MapLibre GL JS
  useEffect(() => {
    if (viewMode !== "map" || !mapContainerRef.current) return;
    if (mapRef.current) return;

    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: mapContainerRef.current,
        style: mapStyleUrl,
        center: [activeLocation.lng, activeLocation.lat],
        zoom: 12.2,
      });
    } catch {
      setViewMode("list");
      return;
    }

    map.on("error", () => {
      // Keep UI usable even if map tiles fail to load
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");

    map.on("load", () => {
      map.addSource("food-spots", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 48,
      });

      map.addLayer({
        id: "clusters",
        type: "circle",
        source: "food-spots",
        filter: ["has", "point_count"],
        paint: {
          "circle-color": "#4A1A5E",
          "circle-radius": ["step", ["get", "point_count"], 18, 10, 24, 30, 30],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#FFFFFF",
        },
      });

      map.addLayer({
        id: "cluster-count",
        type: "symbol",
        source: "food-spots",
        filter: ["has", "point_count"],
        layout: {
          "text-field": ["get", "point_count_abbreviated"],
          "text-size": 12,
        },
        paint: {
          "text-color": "#FFFFFF",
        },
      });

      map.addLayer({
        id: "unclustered-point",
        type: "circle",
        source: "food-spots",
        filter: ["!", ["has", "point_count"]],
        paint: {
          "circle-color": "#5E2280",
          "circle-radius": 9,
          "circle-stroke-width": 3,
          "circle-stroke-color": "#E3A01A",
        },
      });

      map.on("click", "clusters", async (e) => {
        const features = map.queryRenderedFeatures(e.point, {
          layers: ["clusters"],
        });
        const clusterId = features[0]?.properties?.cluster_id;
        const source = map.getSource("food-spots") as maplibregl.GeoJSONSource;
        if (!source || clusterId === undefined) return;
        const zoom = await source.getClusterExpansionZoom(clusterId);
        const geom = features[0]?.geometry as { coordinates: [number, number] };
        map.easeTo({
          center: geom.coordinates as [number, number],
          zoom,
        });
      });

      map.on("click", "unclustered-point", (e) => {
        const id = e.features?.[0]?.properties?.id;
        if (!id) return;
        const found = spotsRef.current.find((s) => s.id === id);
        if (found) setSelectedSpot(found);
      });

      map.on("mouseenter", "unclustered-point", () => {
        map.getCanvas().style.cursor = "pointer";
      });
      map.on("mouseleave", "unclustered-point", () => {
        map.getCanvas().style.cursor = "";
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, mapStyleUrl]);

  const spotsRef = useRef<MapSpotItem[]>([]);
  spotsRef.current = spots;

  // Sync GeoJSON source & center when location or spots update
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.flyTo({
      center: [activeLocation.lng, activeLocation.lat],
      zoom: 12.2,
      duration: 600,
    });

    const updateSource = () => {
      const source = map.getSource("food-spots") as
        | maplibregl.GeoJSONSource
        | undefined;
      if (!source) return;
      source.setData({
        type: "FeatureCollection",
        features: spots.map((s) => ({
          type: "Feature",
          geometry: {
            type: "Point",
            coordinates: [s.longitude, s.latitude],
          },
          properties: {
            id: s.id,
            name: s.name,
          },
        })),
      });
    };

    if (map.isStyleLoaded()) {
      updateSource();
    } else {
      map.once("load", updateSource);
    }
  }, [spots, activeLocation.lat, activeLocation.lng]);

  function handleSearchThisArea() {
    const map = mapRef.current;
    if (!map) return;
    const center = map.getCenter();
    setActiveLocation({
      name: "Map Area",
      city: "Custom Area",
      lat: center.lat,
      lng: center.lng,
      source: "map",
    });
  }

  return (
    <AppShell
      currentUser={currentUser}
      locationSlot={<LocationPicker compact />}
    >
      <div className="flex flex-col h-[calc(100dvh-116px)] md:h-dvh">
        {/* Map Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-card px-4 py-2.5">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {["ALL", "VEG", "NON_VEG", "EGG", "VEGAN"].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDiet(d)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
                  diet === d
                    ? "bg-grape text-paper"
                    : "border border-line bg-paper text-ink"
                )}
              >
                {d === "ALL" ? "All" : d === "NON_VEG" ? "Non-Veg" : d}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {viewMode === "map" && (
              <Button
                size="sm"
                variant="secondary"
                onClick={handleSearchThisArea}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Search this area
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setViewMode((m) => (m === "map" ? "list" : "map"))
              }
            >
              {viewMode === "map" ? (
                <>
                  <List className="h-3.5 w-3.5" /> List ({spots.length})
                </>
              ) : (
                <>
                  <MapIcon className="h-3.5 w-3.5" /> Map
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Map or List Body */}
        {viewMode === "map" ? (
          <div className="relative flex-1 bg-block">
            <div ref={mapContainerRef} className="h-full w-full" />
            <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-card/90 px-3 py-1 font-mono text-[11px] text-muted border border-line shadow-xs">
              Showing {spots.length} community food spots within {radiusKm} km
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {spots.length === 0 ? (
              <EmptyState
                title={`No food spots within ${radiusKm} km`}
                description="Try expanding your discovery radius or pin the first dish spot here."
                action={
                  <Link href="/create">
                    <Button size="sm">Pin a Dish</Button>
                  </Link>
                }
              />
            ) : (
            spots.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSpot(s)}
                className="flex w-full items-center justify-between rounded-2xl border border-line bg-card p-4 text-left hover:border-pin cursor-pointer"
              >
                <div className="min-w-0">
                  <h2 className="truncate font-bold text-base text-ink">
                    {s.name}
                  </h2>
                  <p className="truncate text-xs text-muted">{s.address}</p>
                  <p className="mt-1 font-mono text-xs text-grape">
                    {s.topDishes.map((d) => d.name).join(" · ")}
                  </p>
                </div>
                <span className="shrink-0 ml-3 font-mono text-xs text-muted">
                  {formatDistanceKm(s.distanceKm)}
                </span>
              </button>
            ))
            )}
          </div>
        )}
      </div>

      {/* Marker Bottom Sheet */}
      <BottomSheet
        open={Boolean(selectedSpot)}
        onClose={() => setSelectedSpot(null)}
        title={selectedSpot?.name || ""}
      >
        {selectedSpot && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{selectedSpot.address}</span>
              <span className="font-mono shrink-0 ml-2">
                {formatDistanceKm(selectedSpot.distanceKm)}
              </span>
            </div>

            {selectedSpot.photos.length > 0 && (
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                {selectedSpot.photos.map((url, idx) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={idx}
                    src={url}
                    alt={selectedSpot.name}
                    className="h-24 w-28 shrink-0 rounded-xl object-cover border border-line"
                  />
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="font-mono text-[11px] uppercase text-muted">
                  Community-recommended dishes
                </p>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted">
                  <Users className="h-3.5 w-3.5" />
                  {selectedSpot.contributorCount} contributors
                </span>
              </div>
              {selectedSpot.topDishes.map((d) => (
                <Link
                  key={d.id}
                  href={`/dish/${d.id}`}
                  className="flex items-center justify-between rounded-xl border border-line bg-paper px-3 py-2 hover:border-pin"
                >
                  <div className="flex items-center gap-2">
                    <VegBadge category={d.foodCategory} />
                    <span className="text-sm font-semibold text-ink">
                      {d.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs text-muted">
                    {d.latestPriceInr && <span>~{formatINR(d.latestPriceInr)}</span>}
                    <span>{d.kraveCount} kraves</span>
                  </div>
                </Link>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link href={`/spot/${selectedSpot.slug}`}>
                <Button className="w-full">View Food Spot</Button>
              </Link>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedSpot.latitude},${selectedSpot.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="outline" className="w-full">
                  <Navigation className="h-4 w-4" />
                  Directions
                </Button>
              </a>
            </div>
          </div>
        )}
      </BottomSheet>
    </AppShell>
  );
}
