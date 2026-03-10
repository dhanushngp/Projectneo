import { notFound } from "next/navigation";
import { createSupabaseServerClient, requireServerUser } from "@/lib/supabase/server";
import { CertificateShell } from "./certificate-shell";

export default async function CertificatePage({ params }: { params: Promise<{ code: string }> }) {
  await requireServerUser();
  const { code } = await params;
  const supabase = createSupabaseServerClient();

  const { data: cert } = await supabase
    .from("certificates")
    .select("certificate_html,issued_at,verification_code")
    .eq("verification_code", code)
    .maybeSingle();

  if (!cert) return notFound();

  return <CertificateShell code={cert.verification_code} issuedAt={cert.issued_at} html={cert.certificate_html} />;
}

