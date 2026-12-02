import { NextResponse, type NextRequest } from "next/server";
import { getServiceSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured, serverEnv } from "@/lib/env";
import { deletionSchema } from "@/lib/validation";
import { clientIp, hashIp, memoryRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured() || !serverEnv().serviceRoleKey) {
    return NextResponse.json({ ok: false, error: "Dit formulier is tijdelijk niet beschikbaar." }, { status: 503 });
  }
  if (!memoryRateLimit(`del:${hashIp(clientIp(req.headers))}`, 3, 60 * 60_000)) {
    return NextResponse.json({ ok: false, error: "Te veel verzoeken. Probeer het later opnieuw." }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const parsed = deletionSchema.safeParse(body ?? {});
  if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Ongeldig verzoek." }, { status: 422 });

  const { error } = await getServiceSupabase().from("deletion_requests").insert({
    email: parsed.data.email,
    reference: parsed.data.reference || null,
    message: parsed.data.message || null,
  });
  if (error) return NextResponse.json({ ok: false, error: "Opslaan is mislukt." }, { status: 500 });
  // Same response whether or not the email exists, to avoid revealing who participated.
  return NextResponse.json({ ok: true });
}
