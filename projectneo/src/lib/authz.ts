import type { User } from "@supabase/supabase-js";

export const ADMIN_EMAIL = "dhanush31101@gmail.com";

export function isAdmin(user: User | null) {
  return !!user?.email && user.email.toLowerCase() === ADMIN_EMAIL;
}

