import { redirect } from "next/navigation";
import { getServerUser } from "@/lib/supabase/server";
import { SignupForm } from "./signup-form";

export default async function SignupPage() {
  const user = await getServerUser();
  if (user) redirect("/dashboard");

  return (
    <main className="min-h-screen px-6 py-10">
      <SignupForm />
    </main>
  );
}
