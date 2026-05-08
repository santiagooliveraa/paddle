import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  isOwner: boolean;
};

/**
 * Server-side helper to load the current user + their role from `profiles`.
 * Throws if not authenticated. Use inside Server Components / Actions
 * where the calling layout has already enforced auth.
 */
export async function getCurrentUser(): Promise<CurrentUser> {
  const me = await getCurrentUserOrNull();
  if (!me) throw new Error("No autenticado");
  return me;
}

/**
 * Like getCurrentUser but returns null instead of throwing.
 * Use in pages that may render briefly during auth redirects.
 */
export async function getCurrentUserOrNull(): Promise<CurrentUser | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email ?? "",
    isOwner: profile?.role === "owner",
  };
}
