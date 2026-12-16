# KraveMap

**Discover dishes, not just restaurants.**

KraveMap is a community-driven, dish-first, location-based social food discovery platform built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, PostgreSQL/PostGIS, Auth.js (Google OAuth), Cloudflare R2, and MapLibre GL JS.

## Key Features

- **Dish-First Discovery**: Canonical `FoodSpot` (separate branches preserved) and `Dish` entities with community-reported prices and dietary indicators (`Veg` includes `Vegan`).
- **Location System**: Explore any Indian city (e.g., browse Chennai from Coimbatore) with configurable radius (`1 | 5 | 10 | 25 | 50 km`), PostGIS `ST_DWithin`/`ST_Distance`, and automatic bounding-box + Haversine fallback.
- **Feed & Stories**: Nearby (default), Following, and Trending feeds with cursor pagination, plus 7-day `FoodSpot`-grouped Stories.
- **Interactive Map**: MapLibre GL JS with clustering, bottom sheet previews, map/list toggle, and external directions.
- **Social & KraveList**: Kraves, threaded comments, follows, user blocking, `Hidden Gem` / `Yummy` / `I Insist` / `Hyped` tags, personal KraveList wishlists, and Tried tracking.
- **Shareable KraveCards**: Server-generated PNG share cards (`1200×630`, `1080×1350`, `1080×1920`) with QR codes.
- **Food Trails & Voice Notes**: Ordered multi-stop eating walks and multilingual voice-note reviews.
- **Moderation & Safety**: RBAC (`/admin`), transactional spot/dish merging with alias redirects, audit logs, and EXIF GPS stripping.

## Documentation

- [Setup & Deployment](docs/SETUP.md)
- [Architecture & Schema](docs/ARCHITECTURE.md)
- [API Reference](docs/API.md)
- [Infrastructure & Free-Tier Costs](docs/INFRASTRUCTURE_AND_COSTS.md)
- [Production Launch Checklist](docs/PRODUCTION_CHECKLIST.md)
