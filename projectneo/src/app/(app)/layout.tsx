import type { ReactNode } from "react";
import { requireServerUser } from "@/lib/supabase/server";
import { TopNav } from "@/components/app/topnav";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requireServerUser();
  return (
    <div className="min-h-screen px-6 py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <TopNav user={user} />
        {children}
      </div>
    </div>
  );
}

