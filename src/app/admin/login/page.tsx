import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { LoginForm } from "./LoginForm";
import { getAdminSession } from "@/lib/admin";
import { getServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata: Metadata = { title: "Beheer — inloggen", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const configured = isSupabaseConfigured();
  let signedInAs: string | null = null;
  if (configured) {
    if (await getAdminSession()) redirect("/admin");
    const { data } = await (await getServerSupabase()).auth.getUser();
    signedInAs = data.user?.email ?? null;
  }
  return (
    <main className="flex min-h-dvh items-center justify-center bg-forest-950 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="card p-8">
          <h1 className="font-display text-2xl font-bold text-forest-900">Beheeromgeving</h1>
          <p className="mb-6 mt-1 text-sm text-forest-900/60">Alleen voor geautoriseerde beheerders.</p>
          {!configured ? (
            <p className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">Supabase is nog niet geconfigureerd. Vul de variabelen in <code>.env.local</code> in (zie README).</p>
          ) : signedInAs ? (
            <div className="space-y-4">
              <p className="flex gap-2 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
                <ShieldAlert className="h-5 w-5 shrink-0" /> {signedInAs} heeft geen beheerdersrechten.
              </p>
              <form action="/auth/signout" method="post"><button className="btn-outline w-full">Uitloggen</button></form>
            </div>
          ) : (
            <LoginForm />
          )}
        </div>
      </div>
    </main>
  );
}
