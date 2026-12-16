import { NextRequest, NextResponse } from "next/server";
import { INDIA_PRESET_LOCATIONS } from "@/lib/geo";
import { serverEnv } from "@/lib/env";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({
      results: INDIA_PRESET_LOCATIONS.map((p) => ({
        name: `${p.name}, ${p.state}`,
        city: p.name,
        lat: p.lat,
        lng: p.lng,
        source: "preset",
      })),
    });
  }

  const lower = q.toLowerCase();
  const presetMatches = INDIA_PRESET_LOCATIONS.filter(
    (p) =>
      p.name.toLowerCase().includes(lower) ||
      p.state.toLowerCase().includes(lower)
  ).map((p) => ({
    name: `${p.name}, ${p.state}`,
    city: p.name,
    lat: p.lat,
    lng: p.lng,
    source: "preset",
  }));

  if (serverEnv.MAP_GEOCODER_PROVIDER === "none") {
    return NextResponse.json({ results: presetMatches });
  }

  try {
    const url = new URL("/search", serverEnv.NOMINATIM_BASE_URL);
    url.searchParams.set("q", q);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "6");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("countrycodes", "in");

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": serverEnv.NOMINATIM_USER_AGENT },
      signal: AbortSignal.timeout(3500),
    });

    if (!res.ok) {
      return NextResponse.json({ results: presetMatches });
    }

    const data = (await res.json()) as Array<{
      display_name: string;
      lat: string;
      lon: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        suburb?: string;
        state_district?: string;
        state?: string;
      };
    }>;

    const remote = data.map((item) => {
      const city =
        item.address?.city ||
        item.address?.town ||
        item.address?.village ||
        item.address?.state_district ||
        item.display_name.split(",")[0]?.trim() ||
        "India";
      const label = [item.address?.suburb, city, item.address?.state]
        .filter(Boolean)
        .join(", ");
      return {
        name: label || item.display_name,
        city,
        lat: Number(item.lat),
        lng: Number(item.lon),
        source: "search",
      };
    });

    return NextResponse.json({
      results: [...presetMatches, ...remote].slice(0, 8),
    });
  } catch {
    return NextResponse.json({ results: presetMatches });
  }
}
