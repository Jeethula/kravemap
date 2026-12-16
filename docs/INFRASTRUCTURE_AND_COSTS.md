# Free-Tier Infrastructure, Limits & Cost Triggers

| Service | Recommended Free Tier | Known Limits | Cost Trigger |
|---|---|---|---|
| **PostgreSQL** | Neon Free / Supabase Free | Neon: 0.5 GB storage, 190 compute hrs/mo; Supabase: 500 MB DB | Exceeding 500 MB (mostly text/indexes; media is in R2) |
| **Media Storage** | Cloudflare R2 | 10 GB/mo storage, 1M Class A ops, 10M Class B ops, **0 egress fees** | >10 GB stored media or >1M uploads/mo |
| **App Hosting** | Cloudflare Workers / Vercel Hobby | Workers Free: 100k req/day, 10ms CPU/req (Paid \$5/mo removes CPU cap) | High SSR traffic or heavy PNG card generation |
| **Map Tiles** | OpenFreeMap | Community-hosted free vector tiles | High production traffic → self-host PMTiles on R2 |
| **Geocoding** | Nominatim (OSM) | Max 1 req/sec, no bulk scraping, requires User-Agent | >1 req/sec → switch to LocationIQ / MapTiler / Google |
| **Place Search** | Photon (Komoot) | Fair-use public endpoint | High search QPS → self-host or paid provider |
| **Auth** | Auth.js + Google OAuth | Free | N/A |
| **Voice AI** | `VOICE_AI_PROVIDER=none` | Original audio playback works free | Enabling Whisper/translation APIs incurs per-minute cost |

## Built-in Quotas & Protections

- Max 5 media items per post (`MAX_MEDIA_PER_POST`)
- Max 10 MB per image (`MAX_IMAGE_BYTES`, compressed client-side to WebP)
- Max 30 MB / 30s per video (`MAX_VIDEO_BYTES`, `MAX_VIDEO_SECONDS`)
- Max 5 MB / 45s per voice note (`MAX_AUDIO_BYTES`, `MAX_AUDIO_SECONDS`)
- Sliding-window rate limits on posting, commenting, uploading, reporting, and waitlist signups.
