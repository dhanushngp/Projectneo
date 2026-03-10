import { redirect } from "next/navigation";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";
import { ImportClient } from "./import-client";

export default async function CourseImportPage({ params }: { params: Promise<{ courseId: string }> }) {
  const user = await requireServerUser();
  const { courseId } = await params;
  const supabase = createSupabaseServerClient();

  const { data: course } = await supabase
    .from("courses")
    .select("id,user_id,playlist_id,playlist_url")
    .eq("id", courseId)
    .maybeSingle();

  if (!course) redirect("/dashboard");
  if (course.user_id !== user.id) redirect("/dashboard");

  return <ImportClient courseId={course.id} playlistId={course.playlist_id} playlistUrl={course.playlist_url} />;
}

