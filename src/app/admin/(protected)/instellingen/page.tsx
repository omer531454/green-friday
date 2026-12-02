import { requireAdmin } from "@/lib/admin";
import { getServiceSupabase } from "@/lib/supabase/server";
import { ActionForm } from "@/components/admin/ActionForm";
import { updateSettings } from "@/app/admin/actions";
import type { CampaignSettings } from "@/lib/types";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-forest-900/50">{hint}</p>}
    </div>
  );
}

export default async function SettingsPage() {
  await requireAdmin();
  const { data } = await getServiceSupabase().from("campaign_settings").select("*").eq("id", 1).single();
  const s = data as CampaignSettings;
  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Instellingen</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-forest-900">Campagne</h1>
      </div>
      <div className="card max-w-3xl p-6 sm:p-8">
        <ActionForm action={updateSettings} label="Instellingen opslaan" className="btn-dark">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Campagnenaam"><input name="campaign_name" defaultValue={s.campaign_name} className="input" required maxLength={80} /></Field></div>
            <div className="sm:col-span-2"><Field label="Omschrijving"><textarea name="campaign_description" defaultValue={s.campaign_description} rows={3} className="input" maxLength={500} /></Field></div>
            <Field label="Campagnedoel (bomen)" hint="Bepaalt de voortgangsbalk op de website."><input type="number" min={1} name="campaign_goal" defaultValue={s.campaign_goal} className="input" required /></Field>
            <Field label="Max. beschikbare boomtoezeggingen" hint="Toezeggingen boven dit aantal worden geblokkeerd."><input type="number" min={0} name="max_tree_pledges" defaultValue={s.max_tree_pledges} className="input" required /></Field>
            <Field label="Startdatum"><input type="date" name="start_date" defaultValue={s.start_date ?? ""} className="input" /></Field>
            <Field label="Einddatum"><input type="date" name="end_date" defaultValue={s.end_date ?? ""} className="input" /></Field>
            <Field label="Status" hint="Alleen bij 'Actief' kunnen mensen zich aanmelden.">
              <select name="campaign_status" defaultValue={s.campaign_status} className="input">
                <option value="draft">Concept</option><option value="active">Actief</option><option value="paused">Gepauzeerd</option><option value="closed">Afgesloten</option>
              </select>
            </Field>
            <Field label="Bewaartermijn (dagen)" hint="Wordt getoond in de privacyverklaring."><input type="number" min={30} max={3650} name="retention_days" defaultValue={s.retention_days} className="input" required /></Field>
            <div className="sm:col-span-2"><Field label="Standaard plantproject" hint="Wordt vooraf ingevuld bij het vastleggen van een planting."><input name="default_planting_project" defaultValue={s.default_planting_project} className="input" maxLength={120} /></Field></div>
          </div>
        </ActionForm>
      </div>
    </div>
  );
}
