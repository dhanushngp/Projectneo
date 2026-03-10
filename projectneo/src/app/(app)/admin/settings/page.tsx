import { redirect } from "next/navigation";
import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { NeoCard } from "@/components/neo/card";
import { isAdmin } from "@/lib/authz";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";

async function updateSettingsAction(formData: FormData) {
  "use server";
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const certificationMode = String(formData.get("certification_mode") ?? "self_issued");
  const activeTemplateId = String(formData.get("active_template_id") ?? "") || null;

  const admin = createSupabaseAdminClient();
  await admin
    .from("admin_settings")
    .upsert(
      { id: 1, certification_mode: certificationMode, active_template_id: activeTemplateId, updated_at: new Date().toISOString() },
      { onConflict: "id" }
    );
  redirect("/admin");
}

export default async function AdminSettingsPage() {
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const supabase = createSupabaseServerClient();
  const { data: settings } = await supabase
    .from("admin_settings")
    .select("certification_mode,active_template_id")
    .eq("id", 1)
    .maybeSingle();

  const { data: templates } = await supabase
    .from("certificate_templates")
    .select("id,name")
    .order("created_at", { ascending: false });

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-lg font-semibold">Admin settings</div>
        <div className="mt-1 text-sm text-neo-muted">Choose how certificates are issued.</div>
      </div>

      <form action={updateSettingsAction} className="rounded-2xl border border-white/10 bg-neo-panel p-6 space-y-4">
        <NeoCard title="Certification mode">
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="certification_mode"
                value="self_issued"
                defaultChecked={(settings?.certification_mode ?? "self_issued") === "self_issued"}
              />
              <span>Self-issued (auto-issue after completion)</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="radio"
                name="certification_mode"
                value="channel_owner"
                defaultChecked={settings?.certification_mode === "channel_owner"}
              />
              <span>Channel-owner verification (approval workflow)</span>
            </label>
          </div>
        </NeoCard>

        <NeoCard title="Active template (self-issued)">
          <div className="mt-3">
            <select
              className="w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm"
              name="active_template_id"
              defaultValue={settings?.active_template_id ?? ""}
            >
              <option value="">(default / first)</option>
              {(templates ?? []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </NeoCard>

        <div className="flex gap-3">
          <NeoButton type="submit">Save</NeoButton>
          <Link href="/admin">
            <NeoButton variant="ghost" type="button">
              Cancel
            </NeoButton>
          </Link>
        </div>
      </form>
    </main>
  );
}

