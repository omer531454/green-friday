import "server-only";
import sharp from "sharp";
import { getServiceSupabase } from "@/lib/supabase/server";
import { renderCertificatePdf } from "@/lib/pdf/certificate";
import { formatDate } from "@/lib/format";
import { pledgeOf, type Participant } from "@/lib/types";

export class CertificateError extends Error {}

/** Builds the certificate for a participant whose tree has been verified as planted. */
export async function buildCertificate(participantId: string) {
  const svc = getServiceSupabase();
  const { data, error } = await svc
    .from("participants")
    .select("*, tree_pledges(*)")
    .eq("id", participantId)
    .maybeSingle<Participant>();
  if (error) throw error;
  if (!data) throw new CertificateError("Deelnemer niet gevonden.");
  const pledge = pledgeOf(data);
  if (!pledge || pledge.status !== "planted" || !pledge.planted_at || !pledge.certificate_number || !pledge.planting_project) {
    throw new CertificateError("Er kan pas een certificaat worden gemaakt nadat de planting is vastgelegd.");
  }

  let photoDataUri: string | null = null;
  if (pledge.evidence_path) {
    const { data: blob } = await svc.storage.from("planting-evidence").download(pledge.evidence_path);
    if (blob) {
      const jpg = await sharp(Buffer.from(await blob.arrayBuffer()))
        .resize(600, 420, { fit: "cover" })
        .jpeg({ quality: 80 })
        .toBuffer();
      photoDataUri = `data:image/jpeg;base64,${jpg.toString("base64")}`;
    }
  }

  const { data: settings } = await svc.from("campaign_settings").select("campaign_name").eq("id", 1).maybeSingle();

  const pdf = await renderCertificatePdf({
    fullName: `${data.first_name} ${data.last_name}`,
    certificateNumber: pledge.certificate_number,
    plantedAt: formatDate(pledge.planted_at),
    project: pledge.planting_project,
    location: pledge.planting_location,
    photoDataUri,
    campaignName: settings?.campaign_name ?? "Green Friday",
  });
  return { pdf, participant: data, pledge, filename: `green-friday-certificaat-${pledge.certificate_number}.pdf` };
}
