import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { newVerificationCode, renderCertificateHtml } from "@/lib/certificates";

const bodySchema = z.object({
  courseVideoId: z.string().uuid(),
  watchedSeconds: z.number().int().min(0).max(60 * 60 * 24)
});

export async function POST(req: Request) {
  const supabase = createSupabaseServerClient();
  const { data: u } = await supabase.auth.getUser();
  const user = u.user;
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const { courseVideoId, watchedSeconds } = parsed.data;
  const admin = createSupabaseAdminClient();

  // Validate ownership via join
  const { data: cv, error: cvErr } = await admin
    .from("course_videos")
    .select("id,course_id,duration_seconds,courses!inner(user_id,title,playlist_id,status,completed_at)")
    .eq("id", courseVideoId)
    .maybeSingle();
  if (cvErr) return NextResponse.json({ error: "db_error" }, { status: 500 });
  if (!cv) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if ((cv as any).courses.user_id !== user.id) return NextResponse.json({ error: "forbidden" }, { status: 403 });

  const duration = Number(cv.duration_seconds ?? 0);
  const tolerance = duration > 0 ? Math.min(15, Math.max(5, Math.round(duration * 0.02))) : 10;
  const completed = duration > 0 ? watchedSeconds >= Math.max(0, duration - tolerance) : watchedSeconds > 30;

  // Upsert progress (monotonic watched_seconds)
  const { data: existing } = await admin
    .from("video_progress")
    .select("watched_seconds,completed,completed_at")
    .eq("user_id", user.id)
    .eq("course_video_id", courseVideoId)
    .maybeSingle();

  const nextWatched = Math.max(existing?.watched_seconds ?? 0, watchedSeconds);
  const nextCompleted = (existing?.completed ?? false) || completed;
  const nowIso = new Date().toISOString();
  const nextCompletedAt = nextCompleted ? (existing?.completed_at ?? nowIso) : null;

  const { error: upErr } = await admin.from("video_progress").upsert(
    {
      user_id: user.id,
      course_video_id: courseVideoId,
      watched_seconds: nextWatched,
      completed: nextCompleted,
      completed_at: nextCompletedAt,
      last_watched_at: nowIso,
      updated_at: nowIso
    },
    { onConflict: "user_id,course_video_id" }
  );
  if (upErr) return NextResponse.json({ error: "db_error" }, { status: 500 });

  // Check course completion
  const courseId = String((cv as any).course_id);
  const { data: courseVideoRows, error: cvListErr } = await admin
    .from("course_videos")
    .select("id")
    .eq("course_id", courseId);
  if (cvListErr) return NextResponse.json({ error: "db_error" }, { status: 500 });

  const courseVideoIds = courseVideoRows?.map((x) => x.id) ?? [];
  const totalVideos = courseVideoIds.length;

  const { count: completedVideos, error: cErr } = await admin
    .from("video_progress")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .in("course_video_id", courseVideoIds.length > 0 ? courseVideoIds : ["00000000-0000-0000-0000-000000000000"])
    .eq("completed", true);
  if (cErr) return NextResponse.json({ error: "db_error" }, { status: 500 });

  const isCourseComplete = totalVideos > 0 && (completedVideos ?? 0) >= totalVideos;

  if (isCourseComplete) {
    await admin
      .from("courses")
      .update({ status: "completed", completed_at: (cv as any).courses.completed_at ?? nowIso, updated_at: nowIso })
      .eq("id", courseId)
      .eq("user_id", user.id);

    const { data: settings } = await admin.from("admin_settings").select("certification_mode,active_template_id").eq("id", 1).maybeSingle();
    const mode = settings?.certification_mode ?? "self_issued";

    if (mode === "self_issued") {
      // Auto-issue once (idempotent via unique(user_id, course_id))
      const { data: existingCert } = await admin
        .from("certificates")
        .select("id")
        .eq("user_id", user.id)
        .eq("course_id", courseId)
        .maybeSingle();
      if (existingCert?.id) {
        return NextResponse.json({
          ok: true,
          watchedSeconds: nextWatched,
          completed: nextCompleted,
          courseComplete: isCourseComplete,
          certificate: "exists"
        });
      }

      const { data: tpl } = settings?.active_template_id
        ? await admin.from("certificate_templates").select("template_html").eq("id", settings.active_template_id).maybeSingle()
        : await admin.from("certificate_templates").select("template_html").order("created_at", { ascending: true }).limit(1).maybeSingle();

      const templateHtml = tpl?.template_html ?? "<div>Certificate</div>";
      const { data: profile } = await admin.from("profiles").select("display_name").eq("user_id", user.id).maybeSingle();
      const studentName = profile?.display_name ?? user.email ?? "Student";
      const courseTitle = (cv as any).courses.title ?? "YouTube Playlist Course";
      const playlistId = (cv as any).courses.playlist_id ?? "";
      const verificationCode = newVerificationCode();

      const html = renderCertificateHtml(templateHtml, {
        student_name: studentName,
        course_title: courseTitle,
        playlist_id: playlistId,
        issued_date: new Date().toLocaleDateString("en-US"),
        verification_code: verificationCode
      });

      await admin.from("certificates").insert({
        user_id: user.id,
        course_id: courseId,
        verification_code: verificationCode,
        issued_by: null,
        certificate_html: html
      });
    } else {
      await admin.from("channel_verification_requests").upsert(
        {
          user_id: user.id,
          course_id: courseId,
          status: "pending"
        },
        { onConflict: "user_id,course_id" }
      );
    }
  }

  return NextResponse.json({
    ok: true,
    watchedSeconds: nextWatched,
    completed: nextCompleted,
    courseComplete: isCourseComplete
  });
}
