import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { findNearbySpotDistances } from "@/lib/geo";
import { serverEnv } from "@/lib/env";

const resolveSchema = z.object({
  input: z.string().min(3).max(1000),
});

function extractCoordsFromString(text: string): { lat: number; lng: number } | null {
  // Match @lat,lng or q=lat,lng or ll=lat,lng or raw "lat, lng"
  const patterns = [
    /@(-?\d+\.\d+),(-?\d+\.\d+)/,
    /[?&](?:q|ll|destination)=(-?\d+\.\d+),(-?\d+\.\d+)/,
    /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/,
    /^\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)\s*$/,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1] && m?.[2]) {
      const lat = Number(m[1]);
      const lng = Number(m[2]);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Paste a Google Maps / Apple Maps link or coordinates." },
      { status: 400 }
    );
  }

  let raw = parsed.data.input.trim();
  let coords = extractCoordsFromString(raw);

  // Resolve short links like maps.app.goo.gl / goo.gl/maps
  if (!coords && /^https?:\/\//i.test(raw)) {
    try {
      const res = await fetch(raw, {
        method: "GET",
        redirect: "follow",
        headers: { "User-Agent": serverEnv.NOMINATIM_USER_AGENT },
        signal: AbortSignal.timeout(4500),
      });
      raw = res.url || raw;
      coords = extractCoordsFromString(raw);
    } catch {
      // ignore timeout
    }
  }

  if (!coords) {
    return NextResponse.json(
      { error: "Could not detect coordinates from that link. Try pasting a full Google Maps URL or lat, lng." },
      { status: 422 }
    );
  }

  // Real-time match against existing KraveMap FoodSpots within 250m (0.25 km)
  const nearby = await findNearbySpotDistances(coords, 0.25);
  const matchedSpots =
    nearby.length > 0
      ? await prisma.foodSpot.findMany({
          where: { id: { in: nearby.map((n) => n.id) } },
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            locality: true,
            city: true,
            latitude: true,
            longitude: true,
          },
        })
      : [];

  // Reverse geocode address/city/locality via Nominatim if configured
  let address = `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`;
  let locality = "";
  let city = "Coimbatore";
  let state = "Tamil Nadu";

  if (serverEnv.MAP_GEOCODER_PROVIDER !== "none") {
    try {
      const url = new URL("/reverse", serverEnv.NOMINATIM_BASE_URL);
      url.searchParams.set("lat", String(coords.lat));
      url.searchParams.set("lon", String(coords.lng));
      url.searchParams.set("format", "jsonv2");
      const rev = await fetch(url.toString(), {
        headers: { "User-Agent": serverEnv.NOMINATIM_USER_AGENT },
        signal: AbortSignal.timeout(3500),
      });
      if (rev.ok) {
        const data = (await rev.json()) as {
          display_name?: string;
          address?: {
            suburb?: string;
            neighbourhood?: string;
            city?: string;
            town?: string;
            village?: string;
            state_district?: string;
            state?: string;
          };
        };
        if (data.display_name) address = data.display_name;
        locality =
          data.address?.suburb || data.address?.neighbourhood || "";
        city =
          data.address?.city ||
          data.address?.town ||
          data.address?.village ||
          data.address?.state_district ||
          city;
        state = data.address?.state || state;
      }
    } catch {
      // keep fallback
    }
  }

  return NextResponse.json({
    coords,
    address,
    locality,
    city,
    state,
    matchedSpots: matchedSpots.map((s) => ({
      ...s,
      distanceMeters: Math.round(
        (nearby.find((n) => n.id === s.id)?.distanceKm ?? 0) * 1000
      ),
    })),
  });
}
