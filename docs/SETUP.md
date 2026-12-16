# Setup & Deployment Guide

## 1. Local Development

```bash
pnpm install
cp .env.example .env.local
cp .env.local .env
```

Start PostgreSQL 14+ (local, Docker, Neon, or Supabase), then run:

```bash
pnpm prisma generate
pnpm prisma db push
psql "$DATABASE_URL" -f prisma/migrations/0001_postgis_trgm_extensions.sql
pnpm db:seed
pnpm dev
```

In development (`NODE_ENV !== 'production'` and `ENABLE_DEV_AUTH=true`), `/login` provides one-click demo explorer accounts for Coimbatore, Chennai, Madurai, and Admin moderation.

## 2. PostgreSQL (Neon or Supabase Free Tier)

1. Create a free project on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy the connection string into `DATABASE_URL`.
3. Run `pnpm prisma db push` and execute `prisma/migrations/0001_postgis_trgm_extensions.sql` to enable `postgis` and `pg_trgm`.

## 3. Google OAuth

1. In Google Cloud Console → **APIs & Services → Credentials**, create an OAuth 2.0 Web Client.
2. Add authorized redirect URI: `https://<your-domain>/api/auth/callback/google` (and `http://localhost:3000/api/auth/callback/google` for local).
3. Set `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, and `AUTH_SECRET` (`openssl rand -base64 32`).

## 4. Cloudflare R2 Media Storage

1. Create an R2 bucket (`kravemap-media`) in Cloudflare Dashboard.
2. Enable public access (via custom domain or `r2.dev` subdomain) and set `R2_PUBLIC_URL`.
3. Create an R2 API token with **Object Read & Write** permissions and set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`.
4. Configure CORS on the R2 bucket to allow `PUT` from your app origin.
5. Schedule a cron job (`POST /api/uploads/cleanup` with `Authorization: Bearer $CRON_SECRET`) to prune abandoned uploads.

## 5. Map, Geocoding & Place Search Providers

- **Map Tiles**: Configured via `NEXT_PUBLIC_MAP_STYLE_URL` (defaults to `https://tiles.openfreemap.org/styles/liberty`, attribution included by MapLibre).
- **Geocoding**: `MAP_GEOCODER_PROVIDER=nominatim` (rate-limited; set a descriptive `NOMINATIM_USER_AGENT` or swap to a commercial geocoder in production).
- **Place Search**: `PLACE_SEARCH_PROVIDER=photon` (or `none` to rely strictly on community-created `FoodSpot` records).
