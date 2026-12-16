import { FoodCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const ALLOWED_RADII_KM = [1, 5, 10, 25, 50] as const;
export type RadiusKm = (typeof ALLOWED_RADII_KM)[number];
export const DEFAULT_RADIUS_KM: RadiusKm = 25;

export interface GeoPoint {
  lat: number;
  lng: number;
}

export const INDIA_PRESET_LOCATIONS = [
  { name: "Coimbatore", state: "Tamil Nadu", lat: 11.0168, lng: 76.9558 },
  { name: "Chennai", state: "Tamil Nadu", lat: 13.0827, lng: 80.2707 },
  { name: "Madurai", state: "Tamil Nadu", lat: 9.9252, lng: 78.1198 },
  { name: "Bengaluru", state: "Karnataka", lat: 12.9716, lng: 77.5946 },
  { name: "Hyderabad", state: "Telangana", lat: 17.385, lng: 78.4867 },
  { name: "Kochi", state: "Kerala", lat: 9.9312, lng: 76.2673 },
  { name: "Mumbai", state: "Maharashtra", lat: 19.076, lng: 72.8777 },
  { name: "Delhi", state: "Delhi", lat: 28.6139, lng: 77.209 },
] as const;

const EARTH_RADIUS_KM = 6371;

export function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Haversine great-circle distance in kilometers.
 */
export function haversineDistanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Compute bounding box for fast indexed pre-filtering when PostGIS is unavailable.
 */
export function getBoundingBox(center: GeoPoint, radiusKm: number) {
  const latDelta = radiusKm / 111.32;
  const cosLat = Math.max(0.01, Math.cos(toRadians(center.lat)));
  const lngDelta = radiusKm / (111.32 * cosLat);

  return {
    minLat: center.lat - latDelta,
    maxLat: center.lat + latDelta,
    minLng: center.lng - lngDelta,
    maxLng: center.lng + lngDelta,
  };
}

/**
 * Dietary filter semantics:
 * - VEG includes both VEG and VEGAN dishes.
 * - VEGAN includes only VEGAN dishes.
 * - EGG includes only EGG dishes.
 * - NON_VEG includes only NON_VEG dishes.
 */
export function expandDietaryFilter(
  filter?: string | null
): FoodCategory[] | undefined {
  if (!filter || filter === "ALL") return undefined;
  switch (filter.toUpperCase()) {
    case "VEG":
      return [FoodCategory.VEG, FoodCategory.VEGAN];
    case "VEGAN":
      return [FoodCategory.VEGAN];
    case "EGG":
      return [FoodCategory.EGG];
    case "NON_VEG":
      return [FoodCategory.NON_VEG];
    case "UNKNOWN":
      return [FoodCategory.UNKNOWN];
    default:
      return undefined;
  }
}

let postgisAvailableCache: boolean | null = null;

export async function isPostgisAvailable(): Promise<boolean> {
  if (postgisAvailableCache !== null) return postgisAvailableCache;
  try {
    const rows = await prisma.$queryRaw<Array<{ exists: boolean }>>`
      SELECT EXISTS (
        SELECT 1 FROM pg_extension WHERE extname = 'postgis'
      ) AS "exists"
    `;
    postgisAvailableCache = Boolean(rows[0]?.exists);
    return postgisAvailableCache;
  } catch {
    postgisAvailableCache = false;
    return false;
  }
}

/**
 * Find nearby canonical FoodSpot IDs and their distances in km.
 * Uses PostGIS ST_DWithin + ST_Distance when available, otherwise falls back
 * to indexed bounding-box filtering + Haversine distance calculation.
 */
export async function findNearbySpotDistances(
  center: GeoPoint,
  radiusKm: number
): Promise<Array<{ id: string; distanceKm: number }>> {
  const radiusMeters = radiusKm * 1000;
  const hasPostgis = await isPostgisAvailable();

  if (hasPostgis) {
    try {
      const rows = await prisma.$queryRaw<
        Array<{ id: string; distanceMeters: number }>
      >`
        SELECT
          "id",
          ST_Distance(
            ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326)::geography,
            ST_SetSRID(ST_MakePoint(${center.lng}, ${center.lat}), 4326)::geography
          ) AS "distanceMeters"
        FROM "FoodSpot"
        WHERE "moderationStatus" = 'APPROVED'
          AND "mergedIntoId" IS NULL
          AND ST_DWithin(
            ST_SetSRID(ST_MakePoint("longitude", "latitude"), 4326)::geography,
            ST_SetSRID(ST_MakePoint(${center.lng}, ${center.lat}), 4326)::geography,
            ${radiusMeters}
          )
        ORDER BY "distanceMeters" ASC
      `;
      return rows.map((r) => ({
        id: r.id,
        distanceKm: r.distanceMeters / 1000,
      }));
    } catch {
      // Fall through to bounding-box + Haversine fallback
    }
  }

  const box = getBoundingBox(center, radiusKm);
  const candidates = await prisma.foodSpot.findMany({
    where: {
      moderationStatus: "APPROVED",
      mergedIntoId: null,
      latitude: { gte: box.minLat, lte: box.maxLat },
      longitude: { gte: box.minLng, lte: box.maxLng },
    },
    select: {
      id: true,
      latitude: true,
      longitude: true,
    },
  });

  return candidates
    .map((spot) => ({
      id: spot.id,
      distanceKm: haversineDistanceKm(center, {
        lat: spot.latitude,
        lng: spot.longitude,
      }),
    }))
    .filter((item) => item.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
