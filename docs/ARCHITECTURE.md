# KraveMap Architecture

## Core Philosophy & Business Rules

**Discover dishes, not just restaurants.**

- **No business accounts**: Restaurants, street carts, tea shops, and messes are canonical geographic `FoodSpot` entities created and curated by the community — never owned, claimed, or managed by businesses.
- **No commerce**: No ordering, delivery, payments, or table reservations.
- **Branch separation**: Different branches of the same restaurant (e.g., *Sree Annapoorna — RS Puram* vs *Sree Annapoorna — Gandhipuram*) remain distinct `FoodSpot` records.
- **Dietary semantics**: `VEG` discovery queries automatically include `VEGAN` dishes (`expandDietaryFilter`).

## System Architecture

```
Next.js 15 App Router (TypeScript strict)
├── UI & Design System (Tailwind CSS v4, KraveMap brand tokens, Light/Dark, native <dialog>)
├── Client State (TanStack Query + Zustand LocationStore + localStorage post draft)
├── Auth.js v5 (Google OAuth + PrismaAdapter + JWT session; dev-only demo login gated by NODE_ENV)
├── Media Pipeline (Client EXIF GPS strip + WebP compression → R2 presigned PUT or local dev disk)
├── Geo & Search (PostGIS ST_DWithin/ST_Distance + pg_trgm, with automatic BBox + Haversine fallback)
├── MapLibre GL JS (OpenFreeMap / configurable vector style, GeoJSON clustering, bottom sheet)
└── Shareable KraveCards (Satori + @resvg/resvg-js + QRCode PNGs in 1200x630, 1080x1350, 1080x1920)
```

## Database Schema & Relationships

See [`prisma/schema.prisma`](../prisma/schema.prisma) and [`prisma/migrations/0001_postgis_trgm_extensions.sql`](../prisma/migrations/0001_postgis_trgm_extensions.sql).

- **Identity**: `User`, `Account`, `Session`, `VerificationToken`, `UserProfile`
- **Discovery**: `FoodSpot`, `FoodSpotAlias` (preserves merged slugs/redirects), `Dish` (unique per `(foodSpotId, normalizedName)`), `Post`, `PostMedia`, `MediaUpload`
- **Social**: `Follow`, `Krave`, `RecommendationTag`, `PostRecommendationTag`, `Comment` (threaded replies), `SavedDish`, `SavedCollection`, `CollectionItem`, `TriedDish`, `StoryView`, `Notification`, `FoodTrail`, `FoodTrailStop`, `SavedTrail`
- **Trust & Safety**: `Report`, `UserBlock`, `ModerationAction`, `AuditLog`

## Ranking Weights (`src/lib/env.ts`)

- **Nearby Feed**: Distance (`0.42`), Freshness (`0.28`, 72h half-life), Engagement (`0.20`), Contributor Diversity (`0.10`).
- **Trending Feed**: Time-decayed engagement weighting Kraves (`1.0`), Comments (`1.5`), Saves (`2.0`), and distinct contributors.

## Cloudflare Workers / OpenNext Compatibility Note

`wrangler.jsonc` and `open-next.config.ts` are configured for Cloudflare Workers deployment. **Important limitation**: `@resvg/resvg-js` (used by `/api/posts/[id]/card` for server-side PNG rendering) uses a native Rust/N-API binary that does not run inside the Cloudflare Workers V8 isolate. When deploying to Cloudflare Workers, either:
1. Replace `@resvg/resvg-js` with `@resvg/resvg-wasm` (WebAssembly) in `src/app/api/posts/[id]/card/route.tsx`, or
2. Route `/api/posts/[id]/card` to a Node.js serverless function / Cloudflare Browser Rendering.
