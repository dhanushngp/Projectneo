import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { syncCourseFromYouTube } from "@/lib/youtube/api";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(_req: Request, ctx: { params: Promise<{ courseId: string }> }) {
  const supabase = createSupabaseServerClient();
  const { data: u } = await supabase.auth.getUser();
  const user = u.user;
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { courseId } = await ctx.params;

  const { data: course } = await supabase
    .from("courses")
    .select("id,user_id,status")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (course.user_id !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  // If user hasn't connected YouTube, return a clear error so UI can offer "no OAuth import" flow.
  const admin = createSupabaseAdminClient();
  const { data: yt } = await admin
    .from("youtube_accounts")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!yt?.user_id) {
    return NextResponse.json(
      { ok: false, error: "YOUTUBE_NOT_CONNECTED", hint: "Use /course/<id>/import to sync without OAuth." },
      { status: 400 }
    );
  }

  try {
    const result = await syncCourseFromYouTube({ courseId, userId: user.id });
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "sync_failed" },
      { status: 400 }
    );
  }
}
