import Link from "next/link";
import { redirect } from "next/navigation";
import { NeoCard } from "@/components/neo/card";
import { NeoButton } from "@/components/neo/button";
import { isAdmin } from "@/lib/authz";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";

export default async function AdminHomePage() {
  const user = await requireServerUser();
  if (!isAdmin(user)) redirect("/dashboard");

  const supabase = createSupabaseServerClient();
  const { data: settings } = await supabase.from("admin_settings").select("certification_mode").eq("id", 1).maybeSingle();
  const { count: pending } = await supabase
    .from("channel_verification_requests")
    .select("*", { count: "exact", head: true })
    .eq("status", "pending");

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-lg font-semibold">Admin</div>
        <div className="mt-1 text-sm text-neo-muted">Manage certification rules and approvals.</div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <NeoCard title="Certification mode">
          <div className="mt-2 text-xs text-neo-muted">
            Current: <span className="text-neo-text">{settings?.certification_mode ?? "self_issued"}</span>
          </div>
          <div className="mt-3">
            <Link href="/admin/settings">
              <NeoButton className="w-full" variant="ghost">
                Edit settings
              </NeoButton>
            </Link>
          </div>
        </NeoCard>

        <NeoCard title="Verification requests">
          <div className="mt-2 text-xs text-neo-muted">
            Pending approvals: <span className="text-neo-text">{pending ?? 0}</span>
          </div>
          <div className="mt-3">
            <Link href="/admin/requests">
              <NeoButton className="w-full" variant="ghost">
                Review requests
              </NeoButton>
            </Link>
          </div>
        </NeoCard>

        <NeoCard title="Certificate templates">
          <div className="mt-2 text-xs text-neo-muted">Design and update self-issued certificates.</div>
          <div className="mt-3">
            <Link href="/admin/templates">
              <NeoButton className="w-full" variant="ghost">
                Manage templates
              </NeoButton>
            </Link>
          </div>
        </NeoCard>

        <NeoCard title="Quick note">
          When mode is <span className="text-neo-text">channel_owner</span>, completions create a pending request. Approve to issue.
        </NeoCard>
      </div>
    </main>
  );
}

