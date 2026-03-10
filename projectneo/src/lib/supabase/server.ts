import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { publicEnv } from "@/lib/env/public";

export function createSupabaseServerClient() {
  return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookies().getAll();
      },
      setAll(items) {
        const cookieStore = cookies();
        for (const item of items) cookieStore.set(item);
      }
    }
  });
}

export async function getServerUser() {
  const supabase = createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user ?? null;
}

export async function requireServerUser() {
  const user = await getServerUser();
  if (!user) throw new Error("AUTH_REQUIRED");
  return user;
}
