import { describe, it, expect } from "vitest";
import { FoodCategory } from "@prisma/client";
import {
  expandDietaryFilter,
  getBoundingBox,
  haversineDistanceKm,
} from "@/lib/geo";
import { normalizeName, slugify, formatINR, formatDistanceKm } from "@/lib/utils";

describe("Geo & Dietary Helpers", () => {
  it("computes accurate Haversine distance between Coimbatore and Chennai", () => {
    const coimbatore = { lat: 11.0168, lng: 76.9558 };
    const chennai = { lat: 13.0827, lng: 80.2707 };
    const km = haversineDistanceKm(coimbatore, chennai);
    expect(km).toBeGreaterThan(420);
    expect(km).toBeLessThan(440);
  });

  it("computes bounding box enclosing the requested radius", () => {
    const center = { lat: 11.0168, lng: 76.9558 };
    const box = getBoundingBox(center, 25);
    expect(box.minLat).toBeLessThan(center.lat);
    expect(box.maxLat).toBeGreaterThan(center.lat);
    expect(box.minLng).toBeLessThan(center.lng);
    expect(box.maxLng).toBeGreaterThan(center.lng);
  });

  it("includes VEGAN dishes when filtering by VEG", () => {
    const veg = expandDietaryFilter("VEG");
    expect(veg).toContain(FoodCategory.VEG);
    expect(veg).toContain(FoodCategory.VEGAN);
    expect(veg).not.toContain(FoodCategory.NON_VEG);
  });

  it("filters strictly for VEGAN, EGG, and NON_VEG", () => {
    expect(expandDietaryFilter("VEGAN")).toEqual([FoodCategory.VEGAN]);
    expect(expandDietaryFilter("EGG")).toEqual([FoodCategory.EGG]);
    expect(expandDietaryFilter("NON_VEG")).toEqual([FoodCategory.NON_VEG]);
    expect(expandDietaryFilter("ALL")).toBeUndefined();
  });

  it("normalizes and slugifies names consistently", () => {
    expect(normalizeName("Sree Annapoorna (RS Puram)!")).toBe(
      "sree annapoorna rs puram"
    );
    expect(slugify("Sree Annapoorna (RS Puram)")).toBe(
      "sree-annapoorna-rs-puram"
    );
  });

  it("formats INR and distances cleanly", () => {
    expect(formatINR(145)).toBe("₹145");
    expect(formatDistanceKm(0.45)).toBe("450 m");
    expect(formatDistanceKm(3.46)).toBe("3.5 km");
  });
});
