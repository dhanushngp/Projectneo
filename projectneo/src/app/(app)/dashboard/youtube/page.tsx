import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";

export default async function YouTubeConnectPage() {
  await requireServerUser();
  const supabase = createSupabaseServerClient();
  const { data } = await supabase.from("youtube_accounts").select("channel_title,expires_at").maybeSingle();

  return (
    <main className="rounded-2xl border border-white/10 bg-neo-panel p-6">
      <div className="text-lg font-semibold">Connect YouTube</div>
      <div className="mt-1 text-sm text-neo-muted">
        We use YouTube OAuth to ingest playlist metadata and durations.
      </div>

      <div className="mt-6 space-y-3">
        {data?.channel_title ? (
          <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-sm">
            <div className="text-neo-muted">Connected channel</div>
            <div className="mt-1 font-medium">{data.channel_title}</div>
            <div className="mt-1 text-xs text-neo-muted">
              Token expiry: {data.expires_at ? new Date(data.expires_at).toLocaleString() : "unknown"}
            </div>
          </div>
        ) : (
          <div className="text-sm text-neo-muted">Not connected yet.</div>
        )}

        <div className="flex gap-3">
          <Link href="/api/youtube/oauth/start">
            <NeoButton>Connect / Reconnect</NeoButton>
          </Link>
          <Link href="/dashboard">
            <NeoButton variant="ghost">Back</NeoButton>
          </Link>
        </div>
      </div>
    </main>
  );
}
