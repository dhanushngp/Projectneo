import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { parseIso8601DurationToSeconds } from "@/lib/youtube/parse";

type PlaylistItem = { videoId: string; title: string; position: number };

async function fetchJson<T>(url: string, accessToken: string): Promise<T> {
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      Accept: "application/json"
    },
    cache: "no-store"
  });
  if (!res.ok) throw new Error(`YouTube API error ${res.status}`);
  return (await res.json()) as T;
}

export async function syncCourseFromYouTube({
  courseId,
  userId
}: {
  courseId: string;
  userId: string;
}) {
  const supabase = createSupabaseAdminClient();

  const { data: yt, error: ytErr } = await supabase
    .from("youtube_accounts")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (ytErr) throw ytErr;
  if (!yt?.access_token) throw new Error("YOUTUBE_NOT_CONNECTED");

  const { data: course, error: courseErr } = await supabase
    .from("courses")
    .select("id, playlist_id")
    .eq("id", courseId)
    .maybeSingle();
  if (courseErr) throw courseErr;
  if (!course) throw new Error("COURSE_NOT_FOUND");

  const items: PlaylistItem[] = [];
  let pageToken: string | undefined;

  // Fetch playlist items (up to 50 per page)
  for (let i = 0; i < 50; i++) {
    const url = new URL("https://www.googleapis.com/youtube/v3/playlistItems");
    url.searchParams.set("part", "snippet,contentDetails");
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("playlistId", course.playlist_id);
    if (pageToken) url.searchParams.set("pageToken", pageToken);

    const json = await fetchJson<{
      nextPageToken?: string;
      items: Array<{
        snippet: { title: string; position: number };
        contentDetails: { videoId: string };
      }>;
    }>(url.toString(), yt.access_token);

    for (const it of json.items) {
      if (!it.contentDetails?.videoId) continue;
      items.push({ videoId: it.contentDetails.videoId, title: it.snippet?.title ?? "", position: it.snippet?.position ?? 0 });
    }

    if (!json.nextPageToken) break;
    pageToken = json.nextPageToken;
  }

  // Fetch durations in batches of 50
  const durations = new Map<string, number>();
  for (let i = 0; i < items.length; i += 50) {
    const batch = items.slice(i, i + 50);
    const url = new URL("https://www.googleapis.com/youtube/v3/videos");
    url.searchParams.set("part", "contentDetails");
    url.searchParams.set(
      "id",
      batch
        .map((b) => b.videoId)
        .filter(Boolean)
        .join(",")
    );

    const json = await fetchJson<{ items: Array<{ id: string; contentDetails: { duration: string } }> }>(
      url.toString(),
      yt.access_token
    );
    for (const v of json.items) {
      durations.set(v.id, parseIso8601DurationToSeconds(v.contentDetails.duration));
    }
  }

  // Upsert course_videos
  const upserts = items
    .sort((a, b) => a.position - b.position)
    .map((it) => ({
      course_id: courseId,
      video_id: it.videoId,
      position: it.position,
      title: it.title,
      duration_seconds: durations.get(it.videoId) ?? 0
    }));

  if (upserts.length > 0) {
    const { error: upErr } = await supabase.from("course_videos").upsert(upserts, {
      onConflict: "course_id,video_id"
    });
    if (upErr) throw upErr;
  }

  const totalSeconds = upserts.reduce((acc, v) => acc + (v.duration_seconds ?? 0), 0);

  const { error: updCourseErr } = await supabase
    .from("courses")
    .update({
      total_videos: upserts.length,
      total_seconds: totalSeconds,
      status: "synced",
      updated_at: new Date().toISOString()
    })
    .eq("id", courseId);
  if (updCourseErr) throw updCourseErr;

  return { totalVideos: upserts.length, totalSeconds };
}

