# Security, Feature & Production Launch Checklist

## Security Checklist
- [x] Server-side Auth.js session checks on all mutating routes.
- [x] Ownership & RBAC (`USER`, `MODERATOR`, `ADMIN`) enforcement.
- [x] Zod input validation on all API payloads.
- [x] Rate limiting on uploads, posts, comments, reports, and waitlist.
- [x] Client-side EXIF GPS stripping + magic-byte signature validation on uploads.
- [x] Security headers (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`).
- [x] Dev-only demo auth strictly disabled when `NODE_ENV === 'production'`.
- [x] No OAuth, DB, or R2 secrets exposed to client bundles.

## Known Limitations
1. **Video transcoding**: No paid transcoding service is required; uploads are restricted to browser-compatible MP4/WebM (≤30s, ≤30MB).
2. **Voice transcription/translation**: `VOICE_AI_PROVIDER=none` by default; original audio playback is always available without paid AI APIs.
3. **Cloudflare Workers PNG cards**: `@resvg/resvg-js` uses a native binary; swap to `@resvg/resvg-wasm` if deploying `/api/posts/[id]/card` directly to Cloudflare Workers.
4. **Routing travel times**: Food Trails display approximate straight-line distances between stops rather than invented travel times.

## Production Launch Checklist
- [ ] Provision production PostgreSQL (Neon/Supabase) and run `0001_postgis_trgm_extensions.sql`.
- [ ] Configure Google OAuth production redirect URI.
- [ ] Configure Cloudflare R2 bucket, CORS, and `CRON_SECRET` cleanup job.
- [ ] Review and finalize `/legal/privacy`, `/legal/terms`, and `/legal/guidelines`.
- [ ] Remove or keep `isDemo` seed posts isolated from production user metrics.
