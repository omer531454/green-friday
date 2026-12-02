import { requireAdmin } from "@/lib/admin";
import Link from "next/link";
import { getServiceSupabase } from "@/lib/supabase/server";
import { ActionForm } from "@/components/admin/ActionForm";
import { updateDeletionRequest } from "@/app/admin/actions";
import { formatDate } from "@/lib/format";

export default async function PrivacyRequestsPage() {
  await requireAdmin();
  const svc = getServiceSupabase();
  const { data } = await svc.from("deletion_requests").select("*").order("created_at", { ascending: false }).limit(200);
  const requests = data ?? [];
  const emails = [...new Set(requests.filter((r) => r.status === "open").map((r) => r.email as string))];
  const { data: matches } = emails.length
    ? await svc.from("participants").select("id,email").in("email", emails)
    : { data: [] as { id: string; email: string }[] };
  const byEmail = new Map((matches ?? []).map((m) => [m.email.toLowerCase(), m.id]));

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">AVG</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-forest-900">Privacyverzoeken</h1>
        <p className="mt-2 max-w-2xl text-sm text-forest-900/60">Open de gekoppelde registratie, verwijder daar de gegevens permanent en markeer het verzoek als afgehandeld. Reageer binnen één maand.</p>
      </div>
      <div className="space-y-3">
        {requests.length === 0 && <p className="card p-8 text-center text-forest-900/50">Geen verzoeken.</p>}
        {requests.map((r) => {
          const pid = byEmail.get(String(r.email).toLowerCase());
          return (
            <div key={r.id} className="card flex flex-col gap-4 p-5 md:flex-row md:items-start md:justify-between">
              <div className="space-y-1 text-sm">
                <p className="font-semibold text-forest-900">{r.email} {r.reference && <span className="font-mono text-xs text-forest-900/50">· {r.reference}</span>}</p>
                <p className="text-forest-900/55">Ingediend {formatDate(r.created_at, true)} · status: <b>{r.status}</b>{r.handled_by ? ` door ${r.handled_by}` : ""}</p>
                {r.message && <p className="max-w-xl text-forest-900/75">“{r.message}”</p>}
                {r.status === "open" && (pid ? <Link className="font-semibold text-forest-700 underline" href={`/admin/registraties/${pid}`}>Registratie openen</Link> : <p className="text-forest-900/50">Geen registratie gevonden voor dit e-mailadres.</p>)}
              </div>
              {r.status === "open" && (
                <div className="flex gap-2">
                  <ActionForm action={updateDeletionRequest} id={r.id} label="Afgehandeld" className="btn-dark !py-2"><input type="hidden" name="status" value="completed" /></ActionForm>
                  <ActionForm action={updateDeletionRequest} id={r.id} label="Afwijzen" className="btn-outline !py-2"><input type="hidden" name="status" value="rejected" /></ActionForm>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
