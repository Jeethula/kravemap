"use client";

import React, { useState } from "react";
import { MapPin, Navigation, Search, ChevronDown, Clock } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import {
  useLocationStore,
  type ExplorationLocation,
} from "@/lib/location-store";
import { ALLOWED_RADII_KM, INDIA_PRESET_LOCATIONS } from "@/lib/geo-constants";
import { cn } from "@/lib/utils";

export function LocationPicker({ compact = false }: { compact?: boolean }) {
  const {
    activeLocation,
    radiusKm,
    recentLocations,
    setActiveLocation,
    setDeviceLocation,
    setRadiusKm,
  } = useLocationStore();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<ExplorationLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [showGeoExplain, setShowGeoExplain] = useState(false);

  async function handleSearch(q: string) {
    setQuery(q);
    if (q.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(`/api/locations/search?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.results || []);
      }
    } finally {
      setSearching(false);
    }
  }

  function requestBrowserLocation() {
    if (!navigator.geolocation) {
      toast("Location is not supported by this browser. Pick a city manually.", "error");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const coords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setDeviceLocation(coords);

        let name = `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}`;
        let city = "Current Location";
        try {
          const res = await fetch("/api/locations/resolve-map-link", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ input: `${coords.lat}, ${coords.lng}` }),
          });
          if (res.ok) {
            const data = await res.json();
            city = data.locality ? `${data.locality}, ${data.city}` : data.city || city;
            name = data.address || city;
          }
        } catch {
          // keep fallback
        }

        setActiveLocation({
          name,
          city,
          lat: coords.lat,
          lng: coords.lng,
          source: "device",
        });
        setShowGeoExplain(false);
        setOpen(false);
        toast(`Exploring near ${city}`, "success");
      },
      () => {
        toast("Location permission denied. You can choose any city below.", "info");
        setShowGeoExplain(false);
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-line bg-paper/80 px-3 py-1.5 text-left transition-colors hover:border-pin cursor-pointer",
          compact ? "max-w-[190px]" : "w-full justify-between"
        )}
        aria-label="Change exploration location and radius"
      >
        <span className="flex items-center gap-1.5 min-w-0">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-pin" />
          <span className="truncate text-xs font-semibold text-ink">
            {activeLocation.city}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-muted">
            · {radiusKm}km
          </span>
        </span>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted" />
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Exploration Location"
        description="Explore dishes anywhere — e.g. browse Chennai while sitting in Coimbatore."
      >
        <div className="space-y-5">
          {/* Active Location Details */}
          <div className="rounded-xl border border-line bg-paper p-3 text-xs space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
              Active Exploration Location
            </p>
            <p className="font-semibold text-ink">{activeLocation.city}</p>
            <p className="text-muted truncate">{activeLocation.name}</p>
            <p className="font-mono text-[11px] text-muted">
              {activeLocation.lat.toFixed(4)}, {activeLocation.lng.toFixed(4)} · Radius {radiusKm} km
            </p>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search city or locality in India..."
              className="w-full rounded-xl border border-line bg-paper py-2.5 pl-10 pr-4 text-sm text-ink focus:border-pin focus:outline-none"
            />
          </div>

          {/* Current device location */}
          {!showGeoExplain ? (
            <Button
              variant="secondary"
              className="w-full justify-start"
              onClick={() => setShowGeoExplain(true)}
            >
              <Navigation className="h-4 w-4 text-pin" />
              Use my current location
            </Button>
          ) : (
            <div className="rounded-xl border border-pin/30 bg-pin-soft/50 p-3.5 text-xs space-y-2.5">
              <p className="font-medium text-ink">
                KraveMap uses your device location only to calculate distances to
                nearby dishes. Your live location is never shared publicly.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={requestBrowserLocation}>
                  Allow location
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowGeoExplain(false)}
                >
                  Pick manually
                </Button>
              </div>
            </div>
          )}

          {/* Radius Selector */}
          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">
              Discovery Radius
            </p>
            <div className="flex flex-wrap gap-2">
              {ALLOWED_RADII_KM.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRadiusKm(r)}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition-colors cursor-pointer",
                    radiusKm === r
                      ? "bg-grape text-paper"
                      : "border border-line bg-paper text-ink hover:bg-block"
                  )}
                >
                  {r} km
                </button>
              ))}
            </div>
          </div>

          {/* Search results */}
          {searching && (
            <p className="text-xs text-muted">Searching Indian locations…</p>
          )}
          {results.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Matches
              </p>
              {results.map((loc, idx) => (
                <button
                  key={`${loc.name}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActiveLocation(loc);
                    setOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-paper px-3 py-2.5 text-left text-sm hover:border-pin cursor-pointer"
                >
                  <MapPin className="h-4 w-4 shrink-0 text-pin" />
                  <span className="truncate font-medium">{loc.name}</span>
                </button>
              ))}
            </div>
          )}

          {/* Recent locations */}
          {recentLocations.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Recent
              </p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {recentLocations.map((loc, idx) => (
                  <button
                    key={`${loc.city}-${idx}`}
                    type="button"
                    onClick={() => {
                      setActiveLocation(loc);
                      setOpen(false);
                    }}
                    className="flex items-center gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-left text-xs hover:border-pin cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0 text-muted" />
                    <span className="truncate font-medium">{loc.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Preset Indian Cities */}
          <div className="space-y-1.5">
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Popular Cities
            </p>
            <div className="flex flex-wrap gap-1.5">
              {INDIA_PRESET_LOCATIONS.map((city) => (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => {
                    setActiveLocation({
                      name: `${city.name}, ${city.state}`,
                      city: city.name,
                      lat: city.lat,
                      lng: city.lng,
                      source: "preset",
                    });
                    setOpen(false);
                  }}
                  className="rounded-full border border-line bg-paper px-3 py-1 text-xs font-medium hover:border-pin cursor-pointer"
                >
                  {city.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Dialog>
    </>
  );
}
