import { notFound } from "next/navigation";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";
import { CourseClient } from "./course-client";

export default async function CoursePage({
  params,
  searchParams
}: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireServerUser();
  const { courseId } = await params;
  const supabase = createSupabaseServerClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id,title,playlist_url,playlist_id,total_videos,total_seconds,status,completed_at")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) return notFound();

  const { data: videos } = await supabase
    .from("course_videos")
    .select("id,video_id,title,duration_seconds,position")
    .eq("course_id", courseId)
    .order("position", { ascending: true });

  const videoIds = (videos ?? []).map((v) => v.id);
  const { data: progress } =
    videoIds.length > 0
      ? await supabase
          .from("video_progress")
          .select("course_video_id,watched_seconds,completed")
          .eq("user_id", user.id)
          .in("course_video_id", videoIds)
      : { data: [] as Array<{ course_video_id: string; watched_seconds: number; completed: boolean }> };

  const pMap = new Map(progress?.map((p) => [p.course_video_id, p]) ?? []);
  const enriched = (videos ?? []).map((v) => ({
    ...v,
    watched_seconds: pMap.get(v.id)?.watched_seconds ?? 0,
    completed: pMap.get(v.id)?.completed ?? false
  }));

  const sp = await searchParams;
  const sync = sp.sync === "1";

  return <CourseClient course={course} videos={enriched} autoSync={sync} />;
}

