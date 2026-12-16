import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  AUTH_SECRET: z.string().min(16).optional(),
  AUTH_GOOGLE_ID: z.string().optional(),
  AUTH_GOOGLE_SECRET: z.string().optional(),
  ENABLE_DEV_AUTH: z.string().optional(),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET_NAME: z.string().default("kravemap-media"),
  R2_PUBLIC_URL: z.string().optional(),
  MAX_MEDIA_PER_POST: z.coerce.number().int().min(1).max(10).default(5),
  MAX_IMAGE_BYTES: z.coerce.number().int().default(10 * 1024 * 1024),
  MAX_VIDEO_BYTES: z.coerce.number().int().default(30 * 1024 * 1024),
  MAX_VIDEO_SECONDS: z.coerce.number().int().default(30),
  MAX_AUDIO_BYTES: z.coerce.number().int().default(5 * 1024 * 1024),
  MAX_AUDIO_SECONDS: z.coerce.number().int().default(45),
  NEXT_PUBLIC_MAP_STYLE_URL: z
    .string()
    .default("https://tiles.openfreemap.org/styles/liberty"),
  MAP_GEOCODER_PROVIDER: z.enum(["nominatim", "none"]).default("nominatim"),
  NOMINATIM_BASE_URL: z
    .string()
    .default("https://nominatim.openstreetmap.org"),
  NOMINATIM_USER_AGENT: z
    .string()
    .default("KraveMap/1.0 (https://www.kravemap.com)"),
  PLACE_SEARCH_PROVIDER: z.enum(["photon", "none"]).default("photon"),
  PHOTON_BASE_URL: z.string().default("https://photon.komoot.io"),
  VOICE_AI_PROVIDER: z.enum(["none", "whisper_api"]).default("none"),
  NEXT_APP_URL: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_DOMAIN: z.string().default("kravemap.com"),
});

const parsedEnv = envSchema.parse(process.env);
export const serverEnv = {
  ...parsedEnv,
  NEXT_PUBLIC_APP_URL: parsedEnv.NEXT_APP_URL || parsedEnv.NEXT_PUBLIC_APP_URL,
};

export const isR2Configured = Boolean(
  serverEnv.R2_ACCOUNT_ID &&
    serverEnv.R2_ACCESS_KEY_ID &&
    serverEnv.R2_SECRET_ACCESS_KEY &&
    serverEnv.R2_PUBLIC_URL
);

export const RANKING_WEIGHTS = {
  nearby: {
    distanceWeight: 0.42,
    freshnessWeight: 0.28,
    engagementWeight: 0.2,
    contributorDiversityWeight: 0.1,
    halfLifeHours: 72,
  },
  trending: {
    kraveWeight: 1.0,
    commentWeight: 1.5,
    saveWeight: 2.0,
    distinctUserMultiplier: 1.25,
    decayGravity: 1.5,
  },
} as const;
