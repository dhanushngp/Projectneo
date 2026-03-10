import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const supabase = createSupabaseServerClient();

  const { data, error } = await supabase.rpc("get_certificate_for_verification", { p_code: code });
  if (error) return notFound();
  const cert = Array.isArray(data) ? data[0] : null;
  if (!cert?.certificate_html) return notFound();

  return (
    <main className="min-h-screen px-6 py-10">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="rounded-2xl border border-white/10 bg-neo-panel p-6">
          <div className="text-lg font-semibold">Certificate verification</div>
          <div className="mt-1 text-sm text-neo-muted">
            Code: <span className="text-neo-text">{cert.verification_code}</span> • Issued:{" "}
            {new Date(cert.issued_at).toLocaleString()}
          </div>
          <div className="mt-2 text-xs text-neo-muted">
            This page is public and read-only. If this code is shared, the certificate can be validated here.
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white p-6 text-black">
          <div dangerouslySetInnerHTML={{ __html: cert.certificate_html }} />
        </div>
      </div>
    </main>
  );
}

