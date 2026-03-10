import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getServerUser();
  if (user) redirect("/dashboard");

  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/dashboard";
  const message = typeof params.message === "string" ? params.message : null;

  return (
    <main className="min-h-screen px-6 py-10">
      <LoginForm next={next} message={message} />
    </main>
  );
}
