import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { NeoCard } from "@/components/neo/card";
import { getServerUser } from "@/lib/supabase/server";

export default async function HomePage() {
  const user = await getServerUser();

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="text-sm text-neo-muted">ProjectNeo</div>
            <h1 className="text-2xl font-semibold tracking-tight">Turn YouTube playlists into verified learning.</h1>
          </div>
          <div className="flex gap-3">
            {user ? (
              <Link href="/dashboard">
                <NeoButton>Go to Dashboard</NeoButton>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <NeoButton variant="ghost">Log in</NeoButton>
                </Link>
                <Link href="/signup">
                  <NeoButton>Get started</NeoButton>
                </Link>
              </>
            )}
          </div>
        </header>

        <section className="mt-10 grid gap-6 md:grid-cols-3">
          <NeoCard title="Connect">
            Link your YouTube account to ingest playlists, metadata, and durations via the YouTube Data API.
          </NeoCard>
          <NeoCard title="Track">
            Watch inside ProjectNeo with robust progress tracking per video and per course.
          </NeoCard>
          <NeoCard title="Certify">
            After completion, receive a verifiable certificate (admin-controlled verification mode).
          </NeoCard>
        </section>

        <section className="mt-12 rounded-2xl border border-white/10 bg-neo-panel p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm text-neo-muted">MVP-ready architecture</div>
              <div className="mt-1 text-lg font-medium">Supabase Auth + Postgres, YouTube API, modern UI.</div>
            </div>
            <div className="flex gap-3">
              <Link href={user ? "/dashboard" : "/signup"}>
                <NeoButton>Build your first course</NeoButton>
              </Link>
              <Link href="/admin">
                <NeoButton variant="ghost">Admin</NeoButton>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

