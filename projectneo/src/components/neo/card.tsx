import type { ReactNode } from "react";

export function NeoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-neo-panel p-5">
      <div className="text-base font-semibold">{title}</div>
      <div className="mt-2 text-sm leading-relaxed text-neo-muted">{children}</div>
    </div>
  );
}

