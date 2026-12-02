import { NextResponse, type NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { getServiceSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured, publicEnv, serverEnv } from "@/lib/env";
import { registrationSchema, MAX_PHOTO_BYTES, ALLOWED_PHOTO_TYPES } from "@/lib/validation";
import { sanitizeImage, ImageValidationError } from "@/lib/image";
import { clientIp, hashIp, memoryRateLimit, dbRateLimit } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email/send";
import { registrationReceivedEmail } from "@/lib/email/templates";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (status: number, error: string, fieldErrors?: Record<string, string>) =>
  NextResponse.json({ ok: false, error, fieldErrors }, { status });

export async function POST(req: NextRequest) {
  if (!isSupabaseConfigured() || !serverEnv().serviceRoleKey) {
    return fail(503, "Aanmelden is tijdelijk niet mogelijk: de database is nog niet geconfigureerd.");
  }

  // Basic CSRF protection: only accept same-origin form posts.
  const origin = req.headers.get("origin");
  if (origin && origin !== req.nextUrl.origin && (!publicEnv.siteUrl || origin !== publicEnv.siteUrl)) {
    return fail(403, "Ongeldige herkomst van het verzoek.");
  }

  const ipHash = hashIp(clientIp(req.headers));
  if (!memoryRateLimit(ipHash, 5, 10 * 60_000)) {
    return fail(429, "Te veel pogingen. Probeer het over een paar minuten opnieuw.");
  }

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_PHOTO_BYTES + 200_000) return fail(413, "De foto is te groot (maximaal 5 MB).");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Ongeldig formulier.");
  }

  // Honeypot: real users never fill this hidden field.
  if (String(form.get("website") ?? "").length > 0) {
    return NextResponse.json({ ok: true, reference: "GF-RECEIVED", emailSent: false });
  }

  const parsed = registrationSchema.safeParse({
    firstName: form.get("firstName") ?? "",
    lastName: form.get("lastName") ?? "",
    email: form.get("email") ?? "",
    ageConfirmed: form.get("ageConfirmed"),
    participationConfirmed: form.get("participationConfirmed"),
    privacyAccepted: form.get("privacyAccepted"),
    pledgeTermsAccepted: form.get("pledgeTermsAccepted"),
    photoMarketingConsent: form.get("photoMarketingConsent"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return fail(422, "Controleer de gemarkeerde velden.", fieldErrors);
  }
  const input = parsed.data;

  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return fail(422, "Upload een foto van je deelname.", { photo: "Foto is verplicht." });
  if (photo.size > MAX_PHOTO_BYTES) return fail(422, "De foto is te groot.", { photo: "Maximaal 5 MB." });
  if (!(ALLOWED_PHOTO_TYPES as readonly string[]).includes(photo.type)) {
    return fail(422, "Ongeldig bestandstype.", { photo: "Alleen JPG, PNG of WEBP." });
  }

  const svc = getServiceSupabase();

  const { data: settings } = await svc.from("campaign_settings").select("campaign_status,start_date,end_date").eq("id", 1).single();
  const today = new Date().toISOString().slice(0, 10);
  if (
    !settings ||
    settings.campaign_status !== "active" ||
    (settings.start_date && today < settings.start_date) ||
    (settings.end_date && today > settings.end_date)
  ) {
    return fail(403, "De campagne is op dit moment niet open voor nieuwe aanmeldingen.");
  }

  try {
    if (!(await dbRateLimit(svc, ipHash, 10, 60))) return fail(429, "Te veel aanmeldingen vanaf dit netwerk. Probeer het later opnieuw.");
  } catch (e) {
    console.error("[register] rate limit", e);
  }

  const { data: existing } = await svc
    .from("participants")
    .select("id")
    .ilike("email", input.email)
    .neq("status", "rejected")
    .limit(1);
  if (existing && existing.length > 0) {
    return fail(409, "Met dit e-mailadres is al een deelname ingestuurd.", { email: "Dit e-mailadres is al gebruikt." });
  }

  let image;
  try {
    image = await sanitizeImage(Buffer.from(await photo.arrayBuffer()));
  } catch (e) {
    if (e instanceof ImageValidationError) return fail(422, e.message, { photo: e.message });
    throw e;
  }

  const id = randomUUID();
  const photoPath = `${today.slice(0, 7)}/${id}.${image.extension}`;
  const up = await svc.storage.from("submissions").upload(photoPath, image.buffer, { contentType: image.contentType, upsert: false });
  if (up.error) {
    console.error("[register] upload", up.error.message);
    return fail(500, "Het uploaden van je foto is mislukt. Probeer het opnieuw.");
  }

  const { data: row, error } = await svc
    .from("participants")
    .insert({
      id,
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      age_confirmed: input.ageConfirmed,
      participation_confirmed: input.participationConfirmed,
      privacy_accepted: input.privacyAccepted,
      pledge_terms_accepted: input.pledgeTermsAccepted,
      photo_marketing_consent: input.photoMarketingConsent,
      photo_path: photoPath,
      status: "pending",
    })
    .select("id, reference, first_name")
    .single();

  if (error || !row) {
    await svc.storage.from("submissions").remove([photoPath]);
    if (error?.code === "23505") return fail(409, "Met dit e-mailadres is al een deelname ingestuurd.", { email: "Dit e-mailadres is al gebruikt." });
    console.error("[register] insert", error?.message);
    return fail(500, "Opslaan is mislukt. Probeer het opnieuw.");
  }

  const mail = registrationReceivedEmail(row.first_name, row.reference, publicEnv.siteUrl);
  const sent = await sendEmail({ to: input.email, ...mail, idempotencyKey: `received-${row.id}` });
  if (sent.ok) {
    await svc.from("participants").update({ confirmation_email_sent_at: new Date().toISOString() }).eq("id", row.id);
  } else {
    console.warn("[register] confirmation email not sent:", sent.error);
  }

  return NextResponse.json({ ok: true, reference: row.reference, emailSent: sent.ok });
}
