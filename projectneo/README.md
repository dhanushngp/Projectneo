# ProjectNeo

ProjectNeo is a SaaS-style web app that:
- Authenticates users (Supabase Auth).
- Lets users connect a YouTube account (OAuth) and add a playlist link.
- Creates a “course” from the playlist, tracks learning progress per video, and marks completion.
- Issues completion certificates once all videos are completed.
- Provides an admin console (restricted to `dhanush31101@gmail.com`) to manage certification mode:
  - **Channel-owner verification** (request/approve workflow), or
  - **Self-issued certificates** (admin-designed template).

## Tech stack
- Next.js (App Router) + TypeScript
- Tailwind CSS
- Supabase (Auth + Postgres + Storage-ready)
- YouTube: Data API v3 (playlist ingestion) + IFrame Player API (progress tracking in-app)

## 1) Create Supabase project
1. Create a Supabase project.
2. In Supabase SQL editor, run migrations in `supabase/migrations/` in order.
3. (Optional) Run `supabase/seed.sql`.

## 2) Configure environment
Copy `.env.example` to `.env.local` and fill values.

Minimum required for local dev:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `APP_HMAC_SECRET`

Required for YouTube connect + sync:
- `YOUTUBE_CLIENT_ID`
- `YOUTUBE_CLIENT_SECRET`
- `YOUTUBE_REDIRECT_URL` (must match Google OAuth configuration)

## No Google billing / no OAuth mode
If Google Cloud asks for payment/billing, you can still use ProjectNeo without YouTube OAuth:
- Create a course from a playlist as usual.
- Open the course and click **Import playlist (no OAuth)**.

This importer uses the YouTube embedded player to read playlist video IDs and durations and then saves them to Supabase.

## 3) Install & run
From `projectneo/`:
```bash
npm install
npm run dev
```

## Product flow (MVP)
1. User signs up (`/signup`)
2. User connects YouTube (`/dashboard/youtube`)
3. User creates course from playlist (`/dashboard/new`)
4. User syncs playlist to fetch videos/durations:
   - With OAuth: `/course/<id>` → “Sync playlist”
   - Without OAuth: `/course/<id>` → “Import playlist (no OAuth)”
5. User watches inside ProjectNeo → progress updates (`/api/progress`)
6. On completion:
   - `self_issued`: certificate auto-created and visible under `/dashboard/certificates`
   - `channel_owner`: a verification request is created; admin approves in `/admin/requests`

## Notes (important)
### Progress verification model
YouTube does not reliably expose a user’s *actual* watch history for arbitrary playlists. ProjectNeo’s verification is based on:
- Users watching inside ProjectNeo via embedded YouTube player (IFrame API),
- Tracking watched time segments, and
- Marking a video complete once watched time >= video duration (with basic anti-cheat heuristics).

This is a pragmatic MVP approach. For stronger verification, you can add:
- Device-bound sessions, anomaly detection, and
- Proctored/quiz checkpoints per module.

### Admin access
Admin privileges are enforced both in the app and (where possible) in Supabase policies via:
`auth.jwt() ->> 'email' = 'dhanush31101@gmail.com'`
