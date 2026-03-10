import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import { PrintButton } from "./print-button";

export function CertificateShell({
  code,
  issuedAt,
  html
}: {
  code: string;
  issuedAt: string;
  html: string;
}) {
  return (
    <main className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-neo-panel p-6 flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold">Certificate</div>
          <div className="mt-1 text-sm text-neo-muted">
            Code: <span className="text-neo-text">{code}</span> • Issued: {new Date(issuedAt).toLocaleString()}
          </div>
        </div>
        <div className="flex gap-3">
          <Link href={`/verify/${code}`} target="_blank">
            <NeoButton variant="ghost">Public verify link</NeoButton>
          </Link>
          <PrintButton />
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white p-6 text-black">
        <div dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </main>
  );
}

