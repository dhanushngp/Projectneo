import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  videos: z
    .array(
      z.object({
        videoId: z.string().min(5),
        title: z.string().optional().nullable(),
        position: z.number().int().min(0),
        durationSeconds: z.number().int().min(0).max(60 * 60 * 24)
      })
    )
    .min(1)
});

export async function POST(_req: Request, ctx: { params: Promise<{ courseId: string }> }) {
  const supabase = createSupabaseServerClient();
  const { data: u } = await supabase.auth.getUser();
  const user = u.user;
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { courseId } = await ctx.params;

  const parsed = bodySchema.safeParse(await _req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const admin = createSupabaseAdminClient();
  const { data: course } = await admin.from("courses").select("id,user_id").eq("id", courseId).maybeSingle();
  if (!course) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (course.user_id !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const upserts = parsed.data.videos
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((v) => ({
      course_id: courseId,
      video_id: v.videoId,
      position: v.position,
      title: v.title ?? null,
      duration_seconds: v.durationSeconds ?? 0
    }));

  const { error: upErr } = await admin.from("course_videos").upsert(upserts, {
    onConflict: "course_id,video_id"
  });
  if (upErr) return NextResponse.json({ error: "db_error" }, { status: 500 });

  const totalSeconds = upserts.reduce((acc, v) => acc + (v.duration_seconds ?? 0), 0);

  await admin
    .from("courses")
    .update({
      total_videos: upserts.length,
      total_seconds: totalSeconds,
      status: "synced",
      updated_at: new Date().toISOString()
    })
    .eq("id", courseId)
    .eq("user_id", user.id);

  return NextResponse.json({ ok: true, totalVideos: upserts.length, totalSeconds });
}

