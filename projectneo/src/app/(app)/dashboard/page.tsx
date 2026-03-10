import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { NeoCard } from "@/components/neo/card";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const user = await requireServerUser();
  const supabase = createSupabaseServerClient();

  const { data: courses } = await supabase
    .from("courses")
    .select("id,title,playlist_url,total_videos,total_seconds,status,created_at")
    .order("created_at", { ascending: false });

  const { data: yt } = await supabase.from("youtube_accounts").select("channel_title").maybeSingle();

  return (
    <main className="space-y-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-neo-panel p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-sm text-neo-muted">Welcome</div>
          <div className="mt-1 text-xl font-semibold">{user.email}</div>
          <div className="mt-2 text-sm text-neo-muted">
            YouTube:{" "}
            {yt?.channel_title ? (
              <span className="text-neo-text">{yt.channel_title}</span>
            ) : (
              <span>Not connected</span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/youtube">
            <NeoButton variant="ghost">Connect YouTube</NeoButton>
          </Link>
          <Link href="/dashboard/new">
            <NeoButton>Create course from playlist</NeoButton>
          </Link>
        </div>
      </div>

      <section className="grid gap-4">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold">Your courses</div>
        </div>
        {courses && courses.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2">
            {courses.map((c) => (
              <NeoCard key={c.id} title={c.title ?? "Untitled playlist"}>
                <div className="mt-2 space-y-2 text-xs text-neo-muted">
                  <div className="truncate">Playlist: {c.playlist_url}</div>
                  <div>
                    Videos: <span className="text-neo-text">{c.total_videos}</span> • Total:{" "}
                    <span className="text-neo-text">{Math.round((c.total_seconds ?? 0) / 60)} min</span> • Status:{" "}
                    <span className="text-neo-text">{c.status}</span>
                  </div>
                  <div className="pt-1">
                    <Link href={`/course/${c.id}`}>
                      <NeoButton className="w-full" variant="ghost">
                        Open course
                      </NeoButton>
                    </Link>
                  </div>
                </div>
              </NeoCard>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-neo-panel p-6 text-sm text-neo-muted">
            No courses yet. Create one from a YouTube playlist.
          </div>
        )}
      </section>
    </main>
  );
}

