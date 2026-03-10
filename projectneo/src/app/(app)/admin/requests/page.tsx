import { redirect } from "next/navigation";
import { NeoButton } from "@/components/neo/button";
import { NeoCard } from "@/components/neo/card";
import { isAdmin } from "@/lib/authz";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";
import { newVerificationCode, renderCertificateHtml } from "@/lib/certificates";

async function approveAction(formData: FormData) {
  "use server";
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const requestId = String(formData.get("request_id"));
  const admin = createSupabaseAdminClient();

  const { data: reqRow } = await admin
    .from("channel_verification_requests")
    .select("id,user_id,course_id,courses(title,playlist_id)")
    .eq("id", requestId)
    .maybeSingle();
  if (!reqRow) redirect("/admin/requests");

  const { data: settings } = await admin.from("admin_settings").select("active_template_id").eq("id", 1).maybeSingle();
  const { data: tpl } = settings?.active_template_id
    ? await admin.from("certificate_templates").select("template_html").eq("id", settings.active_template_id).maybeSingle()
    : await admin.from("certificate_templates").select("template_html").order("created_at", { ascending: true }).limit(1).maybeSingle();

  const templateHtml = tpl?.template_html ?? "<div>Certificate</div>";
  const { data: profile } = await admin.from("profiles").select("display_name").eq("user_id", reqRow.user_id).maybeSingle();
  const studentName = profile?.display_name ?? "Student";
  const courseTitle = (reqRow as any).courses?.title ?? "YouTube Playlist Course";
  const playlistId = (reqRow as any).courses?.playlist_id ?? "";
  const verificationCode = newVerificationCode();
  const html = renderCertificateHtml(templateHtml, {
    student_name: studentName,
    course_title: courseTitle,
    playlist_id: playlistId,
    issued_date: new Date().toLocaleDateString("en-US"),
    verification_code: verificationCode
  });

  const { data: existingCert } = await admin
    .from("certificates")
    .select("id")
    .eq("user_id", reqRow.user_id)
    .eq("course_id", reqRow.course_id)
    .maybeSingle();
  if (!existingCert?.id) {
    await admin.from("certificates").insert({
      user_id: reqRow.user_id,
      course_id: reqRow.course_id,
      verification_code: verificationCode,
      issued_by: user.id,
      certificate_html: html
    });
  }

  await admin
    .from("channel_verification_requests")
    .update({ status: "approved", resolved_at: new Date().toISOString(), resolved_by: user.id })
    .eq("id", requestId);

  redirect("/admin/requests");
}

async function rejectAction(formData: FormData) {
  "use server";
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");
  const requestId = String(formData.get("request_id"));
  const admin = createSupabaseAdminClient();
  await admin
    .from("channel_verification_requests")
    .update({ status: "rejected", resolved_at: new Date().toISOString(), resolved_by: user.id })
    .eq("id", requestId);
  redirect("/admin/requests");
}

export default async function RequestsPage() {
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const supabase = createSupabaseServerClient();
  const { data: reqs } = await supabase
    .from("channel_verification_requests")
    .select("id,status,requested_at,user_id,course_id")
    .order("requested_at", { ascending: false })
    .limit(50);

  const userIds = Array.from(new Set((reqs ?? []).map((r) => r.user_id)));
  const courseIds = Array.from(new Set((reqs ?? []).map((r) => r.course_id)));

  const [{ data: profiles }, { data: courses }] = await Promise.all([
    userIds.length
      ? supabase.from("profiles").select("user_id,display_name").in("user_id", userIds)
      : Promise.resolve({ data: [] as Array<{ user_id: string; display_name: string | null }> }),
    courseIds.length
      ? supabase.from("courses").select("id,title").in("id", courseIds)
      : Promise.resolve({ data: [] as Array<{ id: string; title: string | null }> })
  ]);

  const profileMap = new Map((profiles ?? []).map((p) => [p.user_id, p]));
  const courseMap = new Map((courses ?? []).map((c) => [c.id, c]));

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-lg font-semibold">Verification requests</div>
        <div className="mt-1 text-sm text-neo-muted">Approve/reject completions in channel-owner mode.</div>
      </div>

      <div className="grid gap-4">
        {(reqs ?? []).map((r) => (
          <NeoCard key={r.id} title={courseMap.get(r.course_id)?.title ?? "Course"}>
            <div className="mt-2 text-xs text-neo-muted">
              Student: <span className="text-neo-text">{profileMap.get(r.user_id)?.display_name ?? "Unknown"}</span> • Status:{" "}
              <span className="text-neo-text">{r.status}</span> • Requested: {new Date(r.requested_at).toLocaleString()}
            </div>
            {r.status === "pending" ? (
              <div className="mt-3 flex gap-3">
                <form action={approveAction}>
                  <input type="hidden" name="request_id" value={r.id} />
                  <NeoButton type="submit">Approve & issue</NeoButton>
                </form>
                <form action={rejectAction}>
                  <input type="hidden" name="request_id" value={r.id} />
                  <NeoButton variant="danger" type="submit">
                    Reject
                  </NeoButton>
                </form>
              </div>
            ) : null}
          </NeoCard>
        ))}
        {reqs && reqs.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-neo-panel p-6 text-sm text-neo-muted">
            No requests yet.
          </div>
        ) : null}
      </div>
    </main>
  );
}
