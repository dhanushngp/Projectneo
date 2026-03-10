import { redirect } from "next/navigation";
import { NeoButton } from "@/components/neo/button";
import { NeoInput } from "@/components/neo/input";
import { NeoLabel } from "@/components/neo/label";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";
import { extractPlaylistId } from "@/lib/youtube/parse";

async function createCourseAction(formData: FormData) {
  "use server";
  const user = await requireServerUser();
  const playlistUrl = String(formData.get("playlistUrl") ?? "").trim();
  const playlistId = extractPlaylistId(playlistUrl);
  if (!playlistId) return { ok: false, message: "Invalid playlist link." };

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("courses")
    .insert({
      user_id: user.id,
      playlist_url: playlistUrl,
      playlist_id: playlistId
    })
    .select("id")
    .single();

  if (error) return { ok: false, message: error.message };

  redirect(`/course/${data.id}?sync=1`);
}

export default async function NewCoursePage() {
  await requireServerUser();

  return (
    <main className="rounded-2xl border border-white/10 bg-neo-panel p-6">
      <div className="text-lg font-semibold">Create a course</div>
      <div className="mt-1 text-sm text-neo-muted">
        Paste a YouTube playlist link. We’ll ingest videos and durations to build a course.
      </div>

      <form action={createCourseAction} className="mt-6 space-y-4">
        <div className="space-y-1">
          <NeoLabel htmlFor="playlistUrl">Playlist link</NeoLabel>
          <NeoInput
            id="playlistUrl"
            name="playlistUrl"
            placeholder="https://www.youtube.com/playlist?list=..."
            required
          />
        </div>
        <NeoButton type="submit">Create</NeoButton>
      </form>
    </main>
  );
}

