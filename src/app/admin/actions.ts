"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/admin";
import { getServiceSupabase } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { sendEmail } from "@/lib/email/send";
import { pledgeConfirmedEmail, treePlantedEmail } from "@/lib/email/templates";
import { buildCertificate, CertificateError } from "@/lib/certificate";
import { plantingSchema, settingsSchema, sanitizeText, MAX_PHOTO_BYTES } from "@/lib/validation";
import { sanitizeImage, ImageValidationError } from "@/lib/image";
import { formatDate } from "@/lib/format";

export type ActionState = { ok: boolean; message: string } | null;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function idFrom(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) throw new Error("Ongeldig ID.");
  return id;
}

const DB_ERRORS: Record<string, string> = {
  PARTICIPANT_NOT_FOUND: "Deelnemer niet gevonden.",
  PARTICIPANT_NOT_APPROVED: "Keur de deelname eerst goed voordat je een boom toezegt.",
  ALREADY_PLEDGED: "Voor deze deelnemer is al een boom toegezegd.",
  PLEDGE_CAPACITY_REACHED: "Het maximale aantal boomtoezeggingen is bereikt. Verhoog de capaciteit in de instellingen.",
  NOT_PLEDGED: "Er is nog geen boom toegezegd voor deze deelnemer.",
  ALREADY_PLANTED: "De planting is al vastgelegd.",
  INVALID_PLANTING_DATE: "De plantdatum mag niet in de toekomst liggen.",
  PROJECT_REQUIRED: "Vul het plantproject in.",
};
function dbMessage(msg: string) {
  const key = Object.keys(DB_ERRORS).find((k) => msg.includes(k));
  return key ? DB_ERRORS[key] : `Databasefout: ${msg}`;
}

function refresh(id?: string) {
  revalidatePath("/admin");
  if (id) revalidatePath(`/admin/registraties/${id}`);
}

async function audit(actor: string, action: string, targetId?: string, details?: Record<string, unknown>) {
  await getServiceSupabase().from("audit_log").insert({ actor, action, target_id: targetId ?? null, details: details ?? null });
}

export async function approveParticipant(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idFrom(form);
  const svc = getServiceSupabase();
  const { data, error } = await svc
    .from("participants")
    .update({ status: "approved", approved_at: new Date().toISOString(), rejected_at: null, rejection_reason: null, reviewed_by: admin.email })
    .eq("id", id)
    .in("status", ["pending", "rejected"])
    .select("id");
  if (error) return { ok: false, message: error.code === "23505" ? "Er bestaat al een actieve deelname met dit e-mailadres." : error.message };
  if (!data?.length) return { ok: false, message: "Deze deelname is al goedgekeurd." };
  await audit(admin.email, "participant_approved", id);
  refresh(id);
  return { ok: true, message: "Deelname goedgekeurd. Bevestig nu apart de boomtoezegging." };
}

export async function rejectParticipant(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idFrom(form);
  const reason = sanitizeText(String(form.get("reason") ?? "")).slice(0, 300) || null;
  const svc = getServiceSupabase();
  const { data: pledge } = await svc.from("tree_pledges").select("id").eq("participant_id", id).maybeSingle();
  if (pledge) return { ok: false, message: "Er is al een boom toegezegd; deze deelname kan niet meer worden afgewezen." };
  const { data, error } = await svc
    .from("participants")
    .update({ status: "rejected", rejected_at: new Date().toISOString(), approved_at: null, rejection_reason: reason, reviewed_by: admin.email })
    .eq("id", id)
    .in("status", ["pending", "approved"])
    .select("id");
  if (error) return { ok: false, message: error.message };
  if (!data?.length) return { ok: false, message: "Deze deelname is al afgewezen." };
  await audit(admin.email, "participant_rejected", id, { reason });
  refresh(id);
  return { ok: true, message: "Deelname afgewezen." };
}

export async function pledgeTree(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idFrom(form);
  if (form.get("confirmFunding") !== "on") {
    return { ok: false, message: "Bevestig dat er financiering of plantcapaciteit beschikbaar is." };
  }
  const svc = getServiceSupabase();
  const { error } = await svc.rpc("admin_pledge_tree", { p_participant_id: id, p_actor: admin.email });
  if (error) return { ok: false, message: dbMessage(error.message) };

  const { data: p } = await svc.from("participants").select("first_name,email,reference").eq("id", id).single();
  let emailNote = "";
  if (p) {
    const mail = pledgeConfirmedEmail(p.first_name, p.reference, publicEnv.siteUrl);
    const sent = await sendEmail({ to: p.email, ...mail, idempotencyKey: `pledged-${id}` });
    if (sent.ok) {
      await svc.from("participants").update({ approval_email_sent_at: new Date().toISOString() }).eq("id", id);
      emailNote = " Bevestigingsmail verzonden.";
    } else {
      emailNote = ` Let op: e-mail niet verzonden (${sent.error}).`;
    }
  }
  refresh(id);
  return { ok: true, message: `Boom toegezegd.${emailNote}` };
}

export async function resendPledgeEmail(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idFrom(form);
  const svc = getServiceSupabase();
  const { data: p } = await svc
    .from("participants")
    .select("first_name,email,reference,approval_email_sent_at,tree_pledges(id)")
    .eq("id", id)
    .single();
  if (!p || !(p.tree_pledges as unknown[])?.length) return { ok: false, message: "Er is nog geen boom toegezegd." };
  if (p.approval_email_sent_at) return { ok: false, message: "Deze e-mail is al verzonden." };
  const sent = await sendEmail({
    to: p.email,
    ...pledgeConfirmedEmail(p.first_name, p.reference, publicEnv.siteUrl),
    idempotencyKey: `pledged-${id}`,
  });
  if (!sent.ok) return { ok: false, message: sent.error };
  await svc.from("participants").update({ approval_email_sent_at: new Date().toISOString() }).eq("id", id);
  refresh(id);
  return { ok: true, message: "Bevestigingsmail verzonden." };
}

export async function recordPlanting(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idFrom(form);
  const parsed = plantingSchema.safeParse({
    plantedAt: form.get("plantedAt") ?? "",
    location: form.get("location") ?? "",
    project: form.get("project") ?? "",
    confirm: form.get("confirm"),
  });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Ongeldige invoer." };

  const svc = getServiceSupabase();
  let evidencePath: string | null = null;
  const file = form.get("evidence");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_PHOTO_BYTES * 2) return { ok: false, message: "Bewijsfoto is te groot (max. 10 MB)." };
    try {
      const img = await sanitizeImage(Buffer.from(await file.arrayBuffer()));
      evidencePath = `${id}/${randomUUID()}.${img.extension}`;
      const up = await svc.storage.from("planting-evidence").upload(evidencePath, img.buffer, { contentType: img.contentType });
      if (up.error) return { ok: false, message: `Upload mislukt: ${up.error.message}` };
    } catch (e) {
      if (e instanceof ImageValidationError) return { ok: false, message: e.message };
      throw e;
    }
  }

  const { error } = await svc.rpc("admin_record_planting", {
    p_participant_id: id,
    p_planted_at: parsed.data.plantedAt,
    p_location: parsed.data.location,
    p_project: parsed.data.project,
    p_evidence_path: evidencePath,
    p_actor: admin.email,
  });
  if (error) {
    if (evidencePath) await svc.storage.from("planting-evidence").remove([evidencePath]);
    return { ok: false, message: dbMessage(error.message) };
  }
  refresh(id);
  return { ok: true, message: "Planting vastgelegd. Je kunt nu het certificaat bekijken en versturen." };
}

export async function sendCertificate(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idFrom(form);
  const svc = getServiceSupabase();

  let cert;
  try {
    cert = await buildCertificate(id);
  } catch (e) {
    if (e instanceof CertificateError) return { ok: false, message: e.message };
    console.error(e);
    return { ok: false, message: "Certificaat genereren mislukt." };
  }

  // Atomically claim the send so concurrent clicks cannot send twice.
  const { data: claimed, error } = await svc.rpc("claim_certificate_send", { p_participant_id: id });
  if (error) return { ok: false, message: error.message };
  if (!claimed) return { ok: false, message: "Het certificaat is al verzonden." };

  const { participant: p, pledge } = cert;
  const mail = treePlantedEmail(
    p.first_name,
    {
      certificateNumber: pledge.certificate_number!,
      plantedAt: formatDate(pledge.planted_at),
      project: pledge.planting_project!,
      location: pledge.planting_location,
    },
    publicEnv.siteUrl,
  );
  const sent = await sendEmail({
    to: p.email,
    ...mail,
    attachments: [{ filename: cert.filename, content: cert.pdf }],
    idempotencyKey: `certificate-${pledge.certificate_number}`,
  });
  if (!sent.ok) {
    await svc.from("tree_pledges").update({ certificate_sent_at: null }).eq("participant_id", id);
    return { ok: false, message: `Verzenden mislukt: ${sent.error}` };
  }
  await audit(admin.email, "certificate_sent", id, { certificate: pledge.certificate_number });
  refresh(id);
  return { ok: true, message: `Certificaat ${pledge.certificate_number} verzonden naar ${p.email}.` };
}

export async function updateSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = settingsSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Ongeldige invoer." };
  const svc = getServiceSupabase();
  const { error } = await svc.from("campaign_settings").update(parsed.data).eq("id", 1);
  if (error) return { ok: false, message: error.message };
  await audit(admin.email, "settings_updated", undefined, parsed.data);
  revalidatePath("/", "layout");
  return { ok: true, message: "Instellingen opgeslagen. Het live dashboard is bijgewerkt." };
}

/** Permanently deletes a participant, their photo, pledge and evidence (GDPR erasure). */
export async function deleteParticipant(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idFrom(form);
  if (form.get("confirmDelete") !== "VERWIJDER") return { ok: false, message: "Typ VERWIJDER om te bevestigen." };
  const svc = getServiceSupabase();
  const { data: p } = await svc.from("participants").select("photo_path, tree_pledges(evidence_path)").eq("id", id).maybeSingle();
  if (!p) return { ok: false, message: "Deelnemer niet gevonden." };
  if (p.photo_path) await svc.storage.from("submissions").remove([p.photo_path]);
  const evidence = ((p.tree_pledges as { evidence_path: string | null }[]) ?? [])
    .map((t) => t.evidence_path)
    .filter(Boolean) as string[];
  if (evidence.length) await svc.storage.from("planting-evidence").remove(evidence);
  const { error } = await svc.from("participants").delete().eq("id", id);
  if (error) return { ok: false, message: error.message };
  await audit(admin.email, "participant_deleted", id);
  refresh();
  redirect("/admin?deleted=1");
}

export async function updateDeletionRequest(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idFrom(form);
  const status = String(form.get("status"));
  if (!["completed", "rejected"].includes(status)) return { ok: false, message: "Ongeldige status." };
  const { error } = await getServiceSupabase()
    .from("deletion_requests")
    .update({ status, handled_at: new Date().toISOString(), handled_by: admin.email })
    .eq("id", id);
  if (error) return { ok: false, message: error.message };
  revalidatePath("/admin/privacy");
  return { ok: true, message: "Verzoek bijgewerkt." };
}
