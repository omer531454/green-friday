import "server-only";
import { redirect } from "next/navigation";
import { getServerSupabase, getServiceSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured, serverEnv } from "@/lib/env";

export interface AdminSession {
  email: string;
  userId: string;
}

/**
 * Returns the admin session if the signed-in Supabase user is on the allowlist.
 * The allowlist is the union of the ADMIN_EMAILS env var and the admin_users table.
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await getServerSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user?.email) return null;
  const email = data.user.email.toLowerCase();

  if (serverEnv().adminEmails.includes(email)) return { email, userId: data.user.id };

  try {
    const svc = getServiceSupabase();
    const { data: row } = await svc.from("admin_users").select("id").ilike("email", email).maybeSingle();
    if (row) return { email, userId: data.user.id };
  } catch {
    return null;
  }
  return null;
}

export async function requireAdmin(): Promise<AdminSession> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
}

/** For route handlers: returns null instead of redirecting. */
export async function assertAdmin(): Promise<AdminSession | null> {
  return getAdminSession();
}
