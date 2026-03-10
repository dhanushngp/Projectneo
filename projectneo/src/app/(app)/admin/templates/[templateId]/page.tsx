import { redirect } from "next/navigation";
import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { NeoInput } from "@/components/neo/input";
import { NeoLabel } from "@/components/neo/label";
import { isAdmin } from "@/lib/authz";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";

async function saveTemplateAction(formData: FormData) {
  "use server";
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const id = String(formData.get("id"));
  const name = String(formData.get("name") ?? "").trim();
  const templateHtml = String(formData.get("template_html") ?? "");
  const admin = createSupabaseAdminClient();
  await admin
    .from("certificate_templates")
    .update({ name, template_html: templateHtml, updated_at: new Date().toISOString() })
    .eq("id", id);
  redirect("/admin/templates");
}

export default async function EditTemplatePage({ params }: { params: Promise<{ templateId: string }> }) {
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const { templateId } = await params;
  const supabase = createSupabaseServerClient();
  const { data: tpl } = await supabase
    .from("certificate_templates")
    .select("id,name,template_html,updated_at")
    .eq("id", templateId)
    .maybeSingle();
  if (!tpl) redirect("/admin/templates");

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-lg font-semibold">Edit template</div>
        <div className="mt-1 text-sm text-neo-muted">Updated: {new Date(tpl.updated_at).toLocaleString()}</div>
      </div>

      <form action={saveTemplateAction} className="rounded-2xl border border-white/10 bg-neo-panel p-6 space-y-4">
        <input type="hidden" name="id" value={tpl.id} />
        <div className="space-y-1">
          <NeoLabel htmlFor="name">Name</NeoLabel>
          <NeoInput id="name" name="name" defaultValue={tpl.name} required />
        </div>
        <div className="space-y-1">
          <NeoLabel htmlFor="template_html">Template HTML</NeoLabel>
          <textarea
            id="template_html"
            name="template_html"
            defaultValue={tpl.template_html}
            className="h-96 w-full rounded-xl border border-white/10 bg-black/20 p-3 text-sm"
          />
        </div>
        <div className="flex gap-3">
          <NeoButton type="submit">Save</NeoButton>
          <Link href="/admin/templates">
            <NeoButton variant="ghost" type="button">
              Back
            </NeoButton>
          </Link>
        </div>
      </form>
    </main>
  );
}

