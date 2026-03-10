"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { NeoButton } from "@/components/neo/button";

type Course = {
  id: string;
  title: string | null;
  playlist_url: string;
  playlist_id: string;
  total_videos: number;
  total_seconds: number;
  status: string;
  completed_at: string | null;
};

type Video = {
  id: string;
  video_id: string;
  title: string | null;
  duration_seconds: number;
  position: number;
  watched_seconds: number;
  completed: boolean;
};

function formatMinutes(seconds: number) {
  return `${Math.max(0, Math.round(seconds / 60))} min`;
}

export function CourseClient({
  course,
  videos,
  autoSync
}: {
  course: Course;
  videos: Video[];
  autoSync: boolean;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(videos[0]?.id ?? null);
  const selected = useMemo(() => videos.find((v) => v.id === selectedId) ?? null, [selectedId, videos]);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [needsBrowserImport, setNeedsBrowserImport] = useState(false);

  const completedCount = videos.filter((v) => v.completed).length;
  const pct = videos.length > 0 ? Math.round((completedCount / videos.length) * 100) : 0;

  async function syncNow() {
    setSyncError(null);
    setNeedsBrowserImport(false);
    setSyncing(true);
    try {
      const res = await fetch(`/api/courses/${course.id}/sync`, { method: "POST" });
      if (!res.ok) {
        const txt = await res.text();
        const msg = txt || "Sync failed";
        if (msg.includes("YOUTUBE_NOT_CONNECTED")) setNeedsBrowserImport(true);
        throw new Error(msg);
      }
      window.location.href = `/course/${course.id}`;
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    if (autoSync && course.status === "draft") void syncNow();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="space-y-6">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            <div className="text-sm text-neo-muted">Course</div>
            <div className="text-xl font-semibold">{course.title ?? "YouTube Playlist Course"}</div>
            <div className="text-sm text-neo-muted">
              Videos: <span className="text-neo-text">{course.total_videos}</span> • Total:{" "}
              <span className="text-neo-text">{formatMinutes(course.total_seconds ?? 0)}</span> • Progress:{" "}
              <span className="text-neo-text">{pct}%</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <NeoButton variant="ghost" disabled={syncing} onClick={syncNow}>
              {syncing ? "Syncing..." : "Sync playlist"}
            </NeoButton>
            <Link href="/dashboard">
              <NeoButton variant="ghost">Back</NeoButton>
            </Link>
          </div>
        </div>
        {syncError ? <div className="mt-3 text-sm text-neo-danger">Sync error: {syncError}</div> : null}
        {needsBrowserImport ? (
          <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-4 text-sm text-neo-muted">
            YouTube isn’t connected. You can still continue by importing the playlist via the embedded player (no Google billing).
            <div className="mt-3">
              <Link href={`/course/${course.id}/import`}>
                <NeoButton variant="ghost">Import playlist (no OAuth)</NeoButton>
              </Link>
            </div>
          </div>
        ) : null}
        {course.completed_at ? (
          <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4 text-sm">
            Completed on {new Date(course.completed_at).toLocaleString()}.{" "}
            <Link className="underline underline-offset-4" href="/dashboard/certificates">
              View certificate
            </Link>
          </div>
        ) : null}
      </div>

      {course.status === "draft" ? (
        <div className="rounded-2xl border border-white/10 bg-neo-panel p-6 text-sm text-neo-muted">
          This course hasn’t been synced yet. You can sync via YouTube connect, or import without OAuth.
          <div className="mt-3 flex flex-wrap gap-3">
            <Link href={`/course/${course.id}/import`}>
              <NeoButton variant="ghost">Import playlist (no OAuth)</NeoButton>
            </Link>
            <Link href="/dashboard/youtube">
              <NeoButton variant="ghost">Connect YouTube</NeoButton>
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-2xl border border-white/10 bg-neo-panel p-4">
          {selected ? (
            <VideoPlayer video={selected} />
          ) : (
            <div className="p-8 text-sm text-neo-muted">Select a video to start.</div>
          )}
        </section>

        <section className="rounded-2xl border border-white/10 bg-neo-panel p-4">
          <div className="text-sm font-semibold">Playlist</div>
          <div className="mt-3 space-y-2">
            {videos.length === 0 ? (
              <div className="text-sm text-neo-muted">No videos loaded.</div>
            ) : (
              videos.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedId(v.id)}
                  className={`w-full rounded-xl border px-3 py-2 text-left text-sm transition ${
                    v.id === selectedId
                      ? "border-white/20 bg-white/5"
                      : "border-white/10 bg-black/20 hover:bg-white/5"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{v.title ?? "Untitled video"}</div>
                      <div className="mt-0.5 text-xs text-neo-muted">
                        {formatMinutes(v.duration_seconds)} • Watched {formatMinutes(v.watched_seconds)}
                      </div>
                    </div>
                    <div className={`text-xs ${v.completed ? "text-neo-brand2" : "text-neo-muted"}`}>
                      {v.completed ? "Done" : "In progress"}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="mt-4 text-xs text-neo-muted">
            Tip: progress is counted when you watch inside ProjectNeo.
          </div>
        </section>
      </div>
    </main>
  );
}

function VideoPlayer({ video }: { video: Video }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [watched, setWatched] = useState(video.watched_seconds ?? 0);

  useEffect(() => setWatched(video.watched_seconds ?? 0), [video.id, video.watched_seconds]);

  useEffect(() => {
    let cancelled = false;
    let player: any = null;
    let tick: any = null;

    async function ensureApi() {
      if (typeof window === "undefined") return;
      if ((window as any).YT?.Player) return;
      await new Promise<void>((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.async = true;
        tag.onload = () => resolve();
        tag.onerror = () => reject(new Error("Failed to load YouTube API"));
        document.head.appendChild(tag);
        (window as any).onYouTubeIframeAPIReady = () => resolve();
      });
    }

    async function init() {
      setError(null);
      setReady(false);
      try {
        await ensureApi();
        if (cancelled) return;
        player = new (window as any).YT.Player(`neo-yt-${video.id}`, {
          videoId: video.video_id,
          playerVars: {
            modestbranding: 1,
            rel: 0
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              setReady(true);
            },
            onStateChange: (evt: any) => {
              const state = evt?.data;
              // 1 = playing, 2 = paused, 0 = ended
              if (state === 1 && !tick) {
                tick = window.setInterval(async () => {
                  try {
                    const t = Math.floor(player.getCurrentTime?.() ?? 0);
                    setWatched((prev) => Math.max(prev, t));
                    await postProgress(video.id, t);
                  } catch {
                    // ignore
                  }
                }, 15000);
              }
              if (state === 2 || state === 0) {
                if (tick) window.clearInterval(tick);
                tick = null;
                try {
                  const t = Math.floor(player.getCurrentTime?.() ?? 0);
                  setWatched((prev) => Math.max(prev, t));
                  void postProgress(video.id, t);
                } catch {
                  // ignore
                }
              }
            }
          }
        });
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Player failed");
      }
    }

    void init();

    return () => {
      cancelled = true;
      if (tick) window.clearInterval(tick);
      tick = null;
      try {
        player?.destroy?.();
      } catch {
        // ignore
      }
    };
  }, [video.id, video.video_id]);

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-sm text-neo-muted">Now playing</div>
          <div className="mt-1 text-lg font-semibold">{video.title ?? "Untitled video"}</div>
          <div className="mt-1 text-xs text-neo-muted">
            Watched: {Math.round(watched / 60)} min • Duration: {Math.round(video.duration_seconds / 60)} min
          </div>
        </div>
        <a
          className="text-xs text-neo-muted underline underline-offset-4"
          href={`https://www.youtube.com/watch?v=${video.video_id}`}
          target="_blank"
          rel="noreferrer"
        >
          Open on YouTube
        </a>
      </div>

      {error ? <div className="text-sm text-neo-danger">{error}</div> : null}

      <div className="aspect-video w-full overflow-hidden rounded-xl border border-white/10 bg-black/20">
        <div id={`neo-yt-${video.id}`} className="h-full w-full" />
      </div>

      {!ready ? <div className="text-xs text-neo-muted">Loading player…</div> : null}

      <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-neo-muted">
        Completion is recorded when your watched time meets the video duration (with small tolerance).
      </div>
    </div>
  );
}

async function postProgress(courseVideoId: string, watchedSeconds: number) {
  await fetch("/api/progress", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ courseVideoId, watchedSeconds })
  });
}
