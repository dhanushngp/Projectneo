import { redirect } from "next/navigation";
import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { NeoInput } from "@/components/neo/input";
import { NeoLabel } from "@/components/neo/label";
import { isAdmin } from "@/lib/authz";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { requireServerUser } from "@/lib/supabase/server";

async function createTemplateAction(formData: FormData) {
  "use server";
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const name = String(formData.get("name") ?? "Untitled").trim();
  const templateHtml = String(formData.get("template_html") ?? "").trim();
  const admin = createSupabaseAdminClient();
  const { data } = await admin
    .from("certificate_templates")
    .insert({ name, template_html: templateHtml || "<div>Certificate</div>" })
    .select("id")
    .single();
  redirect(`/admin/templates/${data.id}`);
}

export default async function NewTemplatePage() {
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-lg font-semibold">New template</div>
        <div className="mt-1 text-sm text-neo-muted">
          Use variables: <code>{"{{student_name}}"}</code>, <code>{"{{course_title}}"}</code>, <code>{"{{issued_date}}"}</code>,{" "}
          <code>{"{{verification_code}}"}</code>, <code>{"{{playlist_id}}"}</code>.
        </div>
      </div>

      <form action={createTemplateAction} className="rounded-2xl border border-white/10 bg-neo-panel p-6 space-y-4">
        <div className="space-y-1">
          <NeoLabel htmlFor="name">Name</NeoLabel>
          <NeoInput id="name" name="name" required />
        </div>
        <div className="space-y-1">
          <NeoLabel htmlFor="template_html">Template HTML</NeoLabel>
          <textarea
            id="template_html"
            name="template_html"
            className="h-64 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm"
            placeholder="<div>...</div>"
          />
        </div>
        <div className="flex gap-3">
          <NeoButton type="submit">Create</NeoButton>
          <Link href="/admin/templates">
            <NeoButton variant="ghost" type="button">
              Cancel
            </NeoButton>
          </Link>
        </div>
      </form>
    </main>
  );
}

