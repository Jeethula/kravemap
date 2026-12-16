"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ExplorationLocation {
  name: string;
  city: string;
  lat: number;
  lng: number;
  source: "preset" | "search" | "map" | "device";
}

interface LocationState {
  activeLocation: ExplorationLocation;
  deviceLocation: { lat: number; lng: number } | null;
  radiusKm: 1 | 5 | 10 | 25 | 50;
  recentLocations: ExplorationLocation[];
  setActiveLocation: (loc: ExplorationLocation) => void;
  setDeviceLocation: (coords: { lat: number; lng: number } | null) => void;
  setRadiusKm: (radius: 1 | 5 | 10 | 25 | 50) => void;
  clearRecentLocations: () => void;
}

const DEFAULT_LOCATION: ExplorationLocation = {
  name: "Coimbatore, Tamil Nadu",
  city: "Coimbatore",
  lat: 11.0168,
  lng: 76.9558,
  source: "preset",
};

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      activeLocation: DEFAULT_LOCATION,
      deviceLocation: null,
      radiusKm: 25,
      recentLocations: [
        DEFAULT_LOCATION,
        {
          name: "Chennai, Tamil Nadu",
          city: "Chennai",
          lat: 13.0827,
          lng: 80.2707,
          source: "preset",
        },
        {
          name: "Madurai, Tamil Nadu",
          city: "Madurai",
          lat: 9.9252,
          lng: 78.1198,
          source: "preset",
        },
      ],
      setActiveLocation: (loc) =>
        set((state) => {
          const deduped = [
            loc,
            ...state.recentLocations.filter(
              (r) =>
                Math.abs(r.lat - loc.lat) > 0.01 ||
                Math.abs(r.lng - loc.lng) > 0.01
            ),
          ].slice(0, 6);
          return {
            activeLocation: loc,
            recentLocations: deduped,
          };
        }),
      setDeviceLocation: (coords) => set({ deviceLocation: coords }),
      setRadiusKm: (radiusKm) => set({ radiusKm }),
      clearRecentLocations: () => set({ recentLocations: [] }),
    }),
    {
      name: "kravemap-location-v1",
    }
  )
);
