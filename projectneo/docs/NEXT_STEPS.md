# Next steps (production hardening)

## Security
- Store OAuth tokens using Supabase Vault (or encrypt in Postgres with KMS-backed keys); don’t keep raw tokens in plaintext.
- Add refresh-token rotation + automatic refresh (YouTube access tokens expire quickly).
- Add rate limiting on `/api/progress` and `/api/courses/*/sync`.
- Replace email-based admin checks with a robust role model (JWT custom claims + RLS).

## Progress integrity
- Track watched *segments* (time ranges) rather than just max timestamp.
- Add anti-tamper signals: playback-rate caps, seek detection, minimum watch speed, session binding.
- Add quiz checkpoints (per module or per N minutes) for higher-confidence completion.

## Data ingestion
- Background job to sync playlists (Supabase Edge Function + cron or queue).
- Handle private/unlisted playlists and missing videos gracefully.
- Cache playlist/video metadata to reduce YouTube API quota usage.

## Certificates
- Add a dedicated verification page UX (already in `/verify/<code>`).
- Export certificates as PDFs via a server-side renderer.
- Add branded themes per partner channel / cohort.

## Business/MVP features
- Landing page pricing + waitlist.
- Organization accounts (teams, managers, cohorts).
- Webhooks / API for partner channels to approve completions.
- Analytics: completion funnel, retention, cohort performance.

