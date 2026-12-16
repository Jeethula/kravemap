import { prisma } from "@/lib/prisma";
import { serverEnv } from "@/lib/env";
import { haversineDistanceKm } from "@/lib/geo";
import { normalizeName } from "@/lib/utils";

export interface ExternalPlaceCandidate {
  provider: string;
  externalPlaceId: string;
  name: string;
  address: string;
  locality?: string;
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
}

/**
 * Simple Dice coefficient similarity on character bigrams for name/address matching.
 */
export function stringSimilarity(a: string, b: string): number {
  const s1 = normalizeName(a);
  const s2 = normalizeName(b);
  if (!s1 || !s2) return 0;
  if (s1 === s2) return 1;
  if (s1.length < 2 || s2.length < 2) return 0;

  const bigrams1 = new Map<string, number>();
  for (let i = 0; i < s1.length - 1; i++) {
    const bg = s1.slice(i, i + 2);
    bigrams1.set(bg, (bigrams1.get(bg) ?? 0) + 1);
  }

  let matches = 0;
  for (let i = 0; i < s2.length - 1; i++) {
    const bg = s2.slice(i, i + 2);
    const count = bigrams1.get(bg) ?? 0;
    if (count > 0) {
      bigrams1.set(bg, count - 1);
      matches++;
    }
  }

  return (2 * matches) / (s1.length + s2.length - 2);
}

/**
 * Check for possible duplicate FoodSpots before creation.
 * Rules:
 * - Exact provider + externalPlaceId match => definite duplicate.
 * - High name similarity (>= 0.78) within 250m => possible duplicate.
 * - Never auto-merge unrelated businesses solely because they are geographically close.
 */
export async function findDuplicateFoodSpotCandidates(input: {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  externalProvider?: string | null;
  externalPlaceId?: string | null;
}) {
  if (input.externalProvider && input.externalPlaceId) {
    const exact = await prisma.foodSpot.findUnique({
      where: {
        externalProvider_externalPlaceId: {
          externalProvider: input.externalProvider,
          externalPlaceId: input.externalPlaceId,
        },
      },
    });
    if (exact) {
      return [
        {
          spot: exact,
          reason: "Same external place ID",
          confidence: 1,
          distanceMeters: 0,
        },
      ];
    }
  }

  // Search within ~500m bounding box
  const latDelta = 0.005;
  const lngDelta = 0.005;
  const nearby = await prisma.foodSpot.findMany({
    where: {
      mergedIntoId: null,
      latitude: { gte: input.latitude - latDelta, lte: input.latitude + latDelta },
      longitude: { gte: input.longitude - lngDelta, lte: input.longitude + lngDelta },
    },
    take: 25,
  });

  const normInput = normalizeName(input.name);
  return nearby
    .map((spot) => {
      const distanceMeters = Math.round(
        haversineDistanceKm(
          { lat: input.latitude, lng: input.longitude },
          { lat: spot.latitude, lng: spot.longitude }
        ) * 1000
      );
      const nameSim = stringSimilarity(normInput, spot.normalizedName);
      const addrSim = stringSimilarity(input.address, spot.address);
      const confidence = nameSim * 0.7 + addrSim * 0.3;

      return {
        spot,
        distanceMeters,
        nameSim,
        addrSim,
        confidence,
        reason:
          nameSim >= 0.85 && distanceMeters <= 200
            ? "Very similar name and within 200m"
            : "Similar name or address nearby",
      };
    })
    .filter((c) => c.distanceMeters <= 350 && c.nameSim >= 0.65)
    .sort((a, b) => b.confidence - a.confidence);
}

/**
 * Search external place provider (Photon by default) when configured.
 * Falls back gracefully to [] if unavailable or offline.
 */
export async function searchExternalPlaces(
  query: string,
  near?: { lat: number; lng: number }
): Promise<ExternalPlaceCandidate[]> {
  if (serverEnv.PLACE_SEARCH_PROVIDER === "none" || query.trim().length < 2) {
    return [];
  }

  try {
    const url = new URL("/api", serverEnv.PHOTON_BASE_URL);
    url.searchParams.set("q", query.trim());
    url.searchParams.set("limit", "6");
    if (near) {
      url.searchParams.set("lat", String(near.lat));
      url.searchParams.set("lon", String(near.lng));
    }

    const res = await fetch(url.toString(), {
      headers: { "User-Agent": serverEnv.NOMINATIM_USER_AGENT },
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          osm_id?: number;
          osm_type?: string;
          name?: string;
          street?: string;
          district?: string;
          city?: string;
          state?: string;
          country?: string;
        };
      }>;
    };

    return (data.features ?? [])
      .filter((f) => f.properties?.name && f.geometry?.coordinates)
      .map((f) => {
        const props = f.properties!;
        const [lng, lat] = f.geometry!.coordinates!;
        const parts = [props.street, props.district, props.city, props.state]
          .filter(Boolean)
          .join(", ");
        return {
          provider: "photon",
          externalPlaceId: `${props.osm_type || "node"}:${props.osm_id || `${lat},${lng}`}`,
          name: props.name!,
          address: parts || props.name!,
          locality: props.district || undefined,
          city: props.city || props.district || "Unknown",
          state: props.state || "India",
          country: props.country || "India",
          latitude: lat,
          longitude: lng,
        };
      });
  } catch {
    return [];
  }
}
