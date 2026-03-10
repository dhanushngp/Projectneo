import Link from "next/link";
import { NeoButton } from "@/components/neo/button";
import type { User } from "@supabase/supabase-js";
import { isAdmin } from "@/lib/authz";

export function TopNav({ user }: { user: User }) {
  return (
    <header className="flex items-center justify-between rounded-2xl border border-white/10 bg-neo-panel px-4 py-3">
      <div className="flex items-center gap-4">
        <Link href="/dashboard" className="text-sm font-semibold tracking-tight">
          ProjectNeo
        </Link>
        <nav className="hidden gap-3 text-sm text-neo-muted md:flex">
          <Link className="hover:text-neo-text" href="/dashboard">
            Dashboard
          </Link>
          <Link className="hover:text-neo-text" href="/dashboard/certificates">
            Certificates
          </Link>
          {isAdmin(user) ? (
            <Link className="hover:text-neo-text" href="/admin">
              Admin
            </Link>
          ) : null}
        </nav>
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden text-xs text-neo-muted md:block">{user.email}</div>
        <form action="/logout" method="post">
          <NeoButton variant="ghost" type="submit">
            Log out
          </NeoButton>
        </form>
      </div>
    </header>
  );
}

