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
