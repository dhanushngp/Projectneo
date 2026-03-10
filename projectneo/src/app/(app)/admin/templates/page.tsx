import Link from "next/link";
import { redirect } from "next/navigation";
import { NeoButton } from "@/components/neo/button";
import { NeoCard } from "@/components/neo/card";
import { isAdmin } from "@/lib/authz";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";

export default async function TemplatesPage() {
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const supabase = createSupabaseServerClient();
  const { data: templates } = await supabase
    .from("certificate_templates")
    .select("id,name,updated_at")
    .order("updated_at", { ascending: false });

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6 flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold">Certificate templates</div>
          <div className="mt-1 text-sm text-neo-muted">Edit the HTML template used for self-issued certificates.</div>
        </div>
        <Link href="/admin/templates/new">
          <NeoButton>New template</NeoButton>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(templates ?? []).map((t) => (
          <NeoCard key={t.id} title={t.name}>
            <div className="mt-2 text-xs text-neo-muted">Updated: {new Date(t.updated_at).toLocaleString()}</div>
            <div className="mt-3">
              <Link href={`/admin/templates/${t.id}`}>
                <NeoButton className="w-full" variant="ghost">
                  Edit
                </NeoButton>
              </Link>
            </div>
          </NeoCard>
        ))}
        {templates && templates.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-neo-panel p-6 text-sm text-neo-muted">
            No templates yet.
          </div>
        ) : null}
      </div>
    </main>
  );
}

