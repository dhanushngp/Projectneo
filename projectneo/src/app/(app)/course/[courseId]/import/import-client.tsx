"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { NeoButton } from "@/components/neo/button";

type ImportVideo = { videoId: string; position: number; title: string | null; durationSeconds: number };

async function ensureYouTubeApi() {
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

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export function ImportClient({
  courseId,
  playlistId,
  playlistUrl
}: {
  courseId: string;
  playlistId: string;
  playlistUrl: string;
}) {
  const [status, setStatus] = useState<"idle" | "loading" | "importing" | "uploading" | "done" | "error">("idle");
  const [message, setMessage] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [videos, setVideos] = useState<ImportVideo[]>([]);

  const pct = useMemo(() => {
    if (status !== "importing" || videos.length === 0) return null;
    return null;
  }, [status, videos.length]);

  useEffect(() => {
    let cancelled = false;
    let player: any = null;

    async function run() {
      setError(null);
      setStatus("loading");
      setMessage("Loading YouTube playlist…");

      try {
        await ensureYouTubeApi();
        if (cancelled) return;

        const containerId = "neo-import-player";
        player = new (window as any).YT.Player(containerId, {
          height: "0",
          width: "0",
          playerVars: {
            listType: "playlist",
            list: playlistId,
            modestbranding: 1,
            rel: 0
          },
          events: {
            onReady: async () => {
              try {
                if (cancelled) return;

                // Let the playlist metadata populate.
                await sleep(800);
                const ids: string[] = player.getPlaylist?.() ?? [];
                if (!ids || ids.length === 0) throw new Error("Could not read playlist videos (private/empty?).");

                setStatus("importing");
                setMessage(`Reading ${ids.length} videos (this may take a few minutes)…`);

                const results: ImportVideo[] = [];

                for (let i = 0; i < ids.length; i++) {
                  if (cancelled) return;
                  const id = ids[i];
                  player.cueVideoById?.(id);

                  let duration = 0;
                  let title: string | null = null;

                  for (let attempt = 0; attempt < 30; attempt++) {
                    if (cancelled) return;
                    await sleep(250);
                    duration = Math.floor(player.getDuration?.() ?? 0);
                    const data = player.getVideoData?.() ?? null;
                    title = (data?.title as string | undefined) ?? title;
                    if (duration > 0) break;
                  }

                  results.push({ videoId: id, position: i, title: title ?? null, durationSeconds: duration });
                  setMessage(`Read ${i + 1}/${ids.length}…`);
                }

                setVideos(results);
                setStatus("uploading");
                setMessage("Saving course videos to database…");

                const res = await fetch(`/api/courses/${courseId}/videos`, {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({ videos: results })
                });

                if (!res.ok) {
                  const txt = await res.text();
                  throw new Error(txt || "Failed to save videos");
                }

                setStatus("done");
                setMessage("Import complete.");
                window.location.href = `/course/${courseId}`;
              } catch (e) {
                setStatus("error");
                setError(e instanceof Error ? e.message : "Import failed");
              }
            }
          }
        });
      } catch (e) {
        setStatus("error");
        setError(e instanceof Error ? e.message : "Import failed");
      }
    }

    void run();

    return () => {
      cancelled = true;
      try {
        player?.destroy?.();
      } catch {
        // ignore
      }
    };
  }, [courseId, playlistId]);

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-lg font-semibold">Import playlist (no Google billing)</div>
        <div className="mt-1 text-sm text-neo-muted">
          This uses the YouTube embedded player to read the playlist and durations, so you can continue without Google Cloud OAuth/API keys.
        </div>
        <div className="mt-3 text-xs text-neo-muted">Playlist: {playlistUrl}</div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-sm font-semibold">Status</div>
        <div className="mt-2 text-sm text-neo-muted">{message}</div>
        {error ? <div className="mt-2 text-sm text-neo-danger">{error}</div> : null}
        <div className="mt-4 flex gap-3">
          <Link href={`/course/${courseId}`}>
            <NeoButton variant="ghost">Back</NeoButton>
          </Link>
        </div>
      </div>

      <div id="neo-import-player" />
    </main>
  );
}

