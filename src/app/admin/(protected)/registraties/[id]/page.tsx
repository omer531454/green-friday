import { requireAdmin } from "@/lib/admin";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, X, Sprout, TreePine, FileText, Send, Trash2, Mail, ShieldCheck } from "lucide-react";
import { getServiceSupabase } from "@/lib/supabase/server";
import { Badge } from "@/components/admin/AdminShell";
import { ActionForm } from "@/components/admin/ActionForm";
import {
  approveParticipant, rejectParticipant, pledgeTree, resendPledgeEmail, recordPlanting, sendCertificate, deleteParticipant,
} from "@/app/admin/actions";
import { formatDate } from "@/lib/format";
import { pledgeOf, type Participant } from "@/lib/types";

function Step({ n, title, done, active, children }: { n: number; title: string; done?: boolean; active?: boolean; children: React.ReactNode }) {
  return (
    <section className={`card p-6 ${active ? "ring-2 ring-lime-glow" : ""} ${!done && !active ? "opacity-70" : ""}`}>
      <div className="mb-4 flex items-center gap-3">
        <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${done ? "bg-forest-900 text-lime-glow" : active ? "bg-lime-glow text-forest-950" : "bg-mist text-forest-900/50"}`}>
          {done ? <Check className="h-4 w-4" /> : n}
        </span>
        <h2 className="font-display text-lg font-bold text-forest-900">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-forest-900/55">{k}</dt>
      <dd className="text-right font-medium text-forest-900">{v}</dd>
    </div>
  );
}

export default async function RegistrationDetail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const svc = getServiceSupabase();
  const [{ data }, { data: settings }] = await Promise.all([
    svc.from("participants").select("*, tree_pledges(*)").eq("id", id).maybeSingle(),
    svc.from("campaign_settings").select("default_planting_project").eq("id", 1).single(),
  ]);
  if (!data) notFound();
  const p = data as Participant;
  const t = pledgeOf(p);
  const photo = p.photo_path ? (await svc.storage.from("submissions").createSignedUrl(p.photo_path, 600)).data?.signedUrl : null;
  const evidence = t?.evidence_path ? (await svc.storage.from("planting-evidence").createSignedUrl(t.evidence_path, 600)).data?.signedUrl : null;
  const today = new Date().toISOString().slice(0, 10);

  const approved = p.status === "approved";
  const planted = t?.status === "planted";

  return (
    <div className="space-y-6">
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-medium text-forest-900/60 hover:text-forest-900"><ArrowLeft className="h-4 w-4" /> Terug naar overzicht</Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-forest-900/50">{p.reference}</p>
          <h1 className="font-display text-3xl font-bold text-forest-900">{p.first_name} {p.last_name}</h1>
          <p className="text-forest-900/60">{p.email}</p>
        </div>
        <div className="flex gap-2"><Badge value={p.status} />{t && <Badge value={t.status} />}</div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt={`Inzending van ${p.first_name}`} className="max-h-[560px] w-full bg-forest-950 object-contain" />
            ) : (
              <div className="flex h-64 items-center justify-center bg-mist text-forest-900/50">Geen foto beschikbaar</div>
            )}
            <p className="border-t border-forest-900/10 p-3 text-xs text-forest-900/50">Privéfoto — beveiligde link, 10 minuten geldig. Niet delen.</p>
          </div>
          <div className="card p-6">
            <h2 className="mb-2 font-display text-lg font-bold text-forest-900">Gegevens &amp; toestemmingen</h2>
            <dl className="divide-y divide-forest-900/5">
              <Row k="Aangemeld" v={formatDate(p.created_at, true)} />
              <Row k="16+ bevestigd" v={p.age_confirmed ? "Ja" : "Nee"} />
              <Row k="Foto voor promotie" v={p.photo_marketing_consent ? <span className="text-forest-700">Toestemming gegeven</span> : "Geen toestemming"} />
              <Row k="Ontvangstmail" v={p.confirmation_email_sent_at ? formatDate(p.confirmation_email_sent_at, true) : "Niet verzonden"} />
              <Row k="Beoordeeld door" v={p.reviewed_by ?? "—"} />
              {p.rejection_reason && <Row k="Reden afwijzing" v={p.rejection_reason} />}
            </dl>
          </div>
        </div>

        <div className="space-y-4">
          <Step n={1} title="Deelname beoordelen" done={approved} active={p.status === "pending"}>
            {p.status === "approved" && <p className="mb-3 text-sm text-forest-900/70">Goedgekeurd op {formatDate(p.approved_at, true)}.</p>}
            {p.status === "rejected" && <p className="mb-3 text-sm text-red-700">Afgewezen op {formatDate(p.rejected_at, true)}.</p>}
            {!t && (
              <div className="grid gap-4 sm:grid-cols-2">
                {p.status !== "approved" && (
                  <ActionForm action={approveParticipant} id={p.id} label={<><Check className="h-4 w-4" /> Goedkeuren</>} className="btn-dark w-full" />
                )}
                {p.status !== "rejected" && (
                  <ActionForm action={rejectParticipant} id={p.id} label={<><X className="h-4 w-4" /> Afwijzen</>} className="btn-outline w-full !text-red-600" confirmText="Weet je zeker dat je deze deelname wilt afwijzen?">
                    <input name="reason" placeholder="Reden (optioneel, intern)" className="input !py-2 text-sm" maxLength={300} />
                  </ActionForm>
                )}
              </div>
            )}
          </Step>

          <Step n={2} title="Boom toezeggen" done={!!t} active={approved && !t}>
            {t ? (
              <div className="space-y-3 text-sm">
                <p className="text-forest-900/70">Toegezegd op {formatDate(t.pledged_at, true)} door {t.pledged_by}.</p>
                <p className="flex items-center gap-2 text-forest-900/70"><Mail className="h-4 w-4" /> {p.approval_email_sent_at ? `Bevestigingsmail verzonden op ${formatDate(p.approval_email_sent_at, true)}` : "Bevestigingsmail nog niet verzonden."}</p>
                {!p.approval_email_sent_at && <ActionForm action={resendPledgeEmail} id={p.id} label="Bevestigingsmail versturen" className="btn-outline" />}
              </div>
            ) : approved ? (
              <ActionForm action={pledgeTree} id={p.id} label={<><Sprout className="h-4 w-4" /> Boom toezeggen &amp; e-mail sturen</>} className="btn-dark w-full">
                <label className="flex items-start gap-3 rounded-2xl bg-mist p-3 text-sm text-forest-900/80">
                  <input type="checkbox" name="confirmFunding" className="mt-0.5 h-4 w-4 accent-forest-700" required />
                  Ik bevestig dat er financiering of plantcapaciteit beschikbaar is voor deze boom.
                </label>
              </ActionForm>
            ) : (
              <p className="text-sm text-forest-900/55">Keur de deelname eerst goed.</p>
            )}
          </Step>

          <Step n={3} title="Planting vastleggen" done={planted} active={!!t && !planted}>
            {planted && t ? (
              <div className="space-y-3">
                <dl className="divide-y divide-forest-900/5">
                  <Row k="Plantdatum" v={formatDate(t.planted_at)} />
                  <Row k="Project" v={t.planting_project} />
                  <Row k="Locatie" v={t.planting_location ?? "—"} />
                  <Row k="Vastgelegd door" v={t.planting_recorded_by} />
                </dl>
                {evidence && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={evidence} alt="Bewijs van planting" className="max-h-64 w-full rounded-2xl object-cover" />
                )}
              </div>
            ) : t ? (
              <ActionForm
                action={recordPlanting}
                id={p.id}
                encType="multipart/form-data"
                label={<><TreePine className="h-4 w-4" /> Planting bevestigen</>}
                className="btn-dark w-full"
                confirmText="Bevestig je dat deze boom daadwerkelijk is geplant? Dit kan niet ongedaan worden gemaakt."
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className="label">Plantdatum</label><input type="date" name="plantedAt" max={today} required className="input !py-2" /></div>
                  <div><label className="label">Locatie (indien geverifieerd)</label><input name="location" className="input !py-2" maxLength={160} /></div>
                </div>
                <div><label className="label">Plantproject</label><input name="project" required defaultValue={settings?.default_planting_project ?? ""} className="input !py-2" maxLength={120} /></div>
                <div><label className="label">Bewijsfoto (optioneel, max 10 MB)</label><input type="file" name="evidence" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-forest-900 file:px-4 file:py-2 file:text-white" /></div>
                <label className="flex items-start gap-3 rounded-2xl bg-mist p-3 text-sm text-forest-900/80">
                  <input type="checkbox" name="confirm" required className="mt-0.5 h-4 w-4 accent-forest-700" />
                  Ik heb bewijs dat deze boom daadwerkelijk is geplant.
                </label>
              </ActionForm>
            ) : (
              <p className="text-sm text-forest-900/55">Zeg eerst een boom toe.</p>
            )}
          </Step>

          <Step n={4} title="Certificaat" done={!!t?.certificate_sent_at} active={planted && !t?.certificate_sent_at}>
            {planted && t ? (
              <div className="space-y-3">
                <p className="text-sm text-forest-900/70">Certificaatnummer <span className="font-mono font-bold">{t.certificate_number}</span></p>
                <a href={`/api/admin/certificate/${p.id}`} target="_blank" className="btn-outline w-full"><FileText className="h-4 w-4" /> Certificaat genereren / bekijken (PDF)</a>
                {t.certificate_sent_at ? (
                  <p className="flex items-center gap-2 text-sm text-forest-700"><ShieldCheck className="h-4 w-4" /> Verzonden op {formatDate(t.certificate_sent_at, true)}</p>
                ) : (
                  <ActionForm action={sendCertificate} id={p.id} label={<><Send className="h-4 w-4" /> Certificaat e-mailen</>} className="btn-primary w-full" confirmText={`Certificaat versturen naar ${p.email}?`} />
                )}
              </div>
            ) : (
              <p className="text-sm text-forest-900/55">Beschikbaar nadat de planting is vastgelegd.</p>
            )}
          </Step>

          <details className="card p-6">
            <summary className="cursor-pointer text-sm font-semibold text-red-600">Gegevens permanent verwijderen (AVG)</summary>
            <div className="mt-4">
              <ActionForm action={deleteParticipant} id={p.id} label={<><Trash2 className="h-4 w-4" /> Permanent verwijderen</>} className="btn-danger">
                <p className="text-sm text-forest-900/65">Verwijdert de deelnemer, foto, boomtoezegging en bewijs. Statistieken worden automatisch bijgewerkt. Typ <b>VERWIJDER</b> om te bevestigen.</p>
                <input name="confirmDelete" className="input !py-2" autoComplete="off" />
              </ActionForm>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
