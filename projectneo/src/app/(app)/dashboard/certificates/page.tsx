import Link from "next/link";
import { NeoCard } from "@/components/neo/card";
import { NeoButton } from "@/components/neo/button";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";

export default async function CertificatesPage() {
  const user = await requireServerUser();
  const supabase = createSupabaseServerClient();

  const { data: certs } = await supabase
    .from("certificates")
    .select("id,verification_code,issued_at,course_id,courses(title,playlist_id)")
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });

  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
        <div className="text-lg font-semibold">Certificates</div>
        <div className="mt-1 text-sm text-neo-muted">Your verified course completions.</div>
      </div>

      {certs && certs.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {certs.map((c) => (
            <NeoCard key={c.id} title={c.courses?.title ?? "Course"}>
              <div className="mt-2 space-y-2 text-xs text-neo-muted">
                <div>Issued: {new Date(c.issued_at).toLocaleString()}</div>
                <div className="truncate">Verification: {c.verification_code}</div>
                <div className="pt-1">
                  <Link href={`/certificate/${c.verification_code}`}>
                    <NeoButton className="w-full" variant="ghost">
                      View certificate
                    </NeoButton>
                  </Link>
                </div>
              </div>
            </NeoCard>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-neo-panel p-6 text-sm text-neo-muted">
          No certificates yet. Complete a course to generate one (depending on admin certification mode).
        </div>
      )}
    </main>
  );
}

