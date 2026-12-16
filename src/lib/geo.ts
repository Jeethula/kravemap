import { FoodCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  ALLOWED_RADII_KM,
  DEFAULT_RADIUS_KM,
  INDIA_PRESET_LOCATIONS,
  type GeoPoint,
  type RadiusKm,
} from "@/lib/geo-constants";

export {
  ALLOWED_RADII_KM,
  DEFAULT_RADIUS_KM,
  INDIA_PRESET_LOCATIONS,
  type GeoPoint,
  type RadiusKm,
};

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
