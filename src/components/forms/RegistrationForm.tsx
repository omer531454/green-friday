"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, Loader2, RefreshCw, Trash2, Send, CheckCircle2, Mail, AlertCircle } from "lucide-react";

const MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Errors = Partial<Record<string, string>>;

function Check({ name, children, error }: { name: string; children: React.ReactNode; error?: string }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-forest-900/10 bg-white p-4 transition hover:border-forest-900/30 has-[:checked]:border-forest-700 has-[:checked]:bg-lime-soft/30">
        <input type="checkbox" name={name} className="mt-0.5 h-5 w-5 shrink-0 accent-forest-700" aria-invalid={!!error} />
        <span className="text-sm leading-relaxed text-forest-900/80">{children}</span>
      </label>
      {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function RegistrationForm({ open, closedMessage }: { open: boolean; closedMessage?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ reference: string; emailSent: boolean; firstName: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function pick(f: File | undefined) {
    if (!f) return;
    if (!TYPES.includes(f.type)) return setErrors((e) => ({ ...e, photo: "Alleen JPG, JPEG, PNG of WEBP is toegestaan." }));
    if (f.size > MAX) return setErrors((e) => ({ ...e, photo: "Deze foto is groter dan 5 MB." }));
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setErrors((e) => ({ ...e, photo: undefined }));
  }

  function removePhoto() {
    if (preview) URL.revokeObjectURL(preview);
    setFile(null);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    const fd = new FormData(e.currentTarget);
    fd.delete("photo");
    const errs: Errors = {};
    if (!String(fd.get("firstName")).trim()) errs.firstName = "Vul je voornaam in.";
    if (!String(fd.get("lastName")).trim()) errs.lastName = "Vul je achternaam in.";
    if (!/^\S+@\S+\.\S+$/.test(String(fd.get("email")))) errs.email = "Vul een geldig e-mailadres in.";
    if (!file) errs.photo = "Upload een foto van je deelname.";
    for (const [k, m] of [
      ["ageConfirmed", "Je moet 16 jaar of ouder zijn."],
      ["participationConfirmed", "Bevestig je deelname aan de OV-challenge."],
      ["privacyAccepted", "Ga akkoord met de privacyverklaring."],
      ["pledgeTermsAccepted", "Bevestig dat je de voorwaarden begrijpt."],
    ] as const) if (!fd.get(k)) errs[k] = m;
    setErrors(errs);
    if (Object.keys(errs).length) {
      setFormError("Controleer de gemarkeerde velden.");
      return;
    }
    fd.append("photo", file!);
    setSubmitting(true);
    try {
      const res = await fetch("/api/register", { method: "POST", body: fd });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setErrors(json.fieldErrors ?? {});
        setFormError(json.error ?? "Er ging iets mis. Probeer het opnieuw.");
        return;
      }
      setDone({ reference: json.reference, emailSent: json.emailSent, firstName: String(fd.get("firstName")) });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setFormError("Geen verbinding. Controleer je internet en probeer het opnieuw.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="card animate-fade-up overflow-hidden text-center">
        <div className="bg-forest-900 px-6 py-12 text-white">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-lime-glow text-forest-950">
            <CheckCircle2 className="h-10 w-10" />
          </span>
          <h2 className="mt-6 font-display text-3xl font-bold sm:text-4xl">Bedankt, {done.firstName}!</h2>
          <p className="mx-auto mt-3 max-w-md text-white/70">Je deelname is ontvangen en staat klaar voor controle.</p>
        </div>
        <div className="space-y-5 p-8">
          <div className="inline-flex rounded-full bg-lime-soft/60 px-5 py-2 font-mono text-sm font-bold text-forest-900">Referentie: {done.reference}</div>
          <p className="flex items-center justify-center gap-2 text-sm text-forest-900/70">
            <Mail className="h-4 w-4" />
            {done.emailSent ? "We hebben je een bevestiging per e-mail gestuurd." : "Bewaar je referentienummer goed. De bevestigingsmail kon nu niet worden verzonden."}
          </p>
          <ol className="mx-auto max-w-md space-y-2 text-left text-sm text-forest-900/70">
            <li><b className="text-forest-900">1.</b> We controleren je inzending.</li>
            <li><b className="text-forest-900">2.</b> Na goedkeuring en bevestiging wordt een boom namens jou toegezegd.</li>
            <li><b className="text-forest-900">3.</b> Zodra de boom geplant is, ontvang je je certificaat.</li>
          </ol>
          <Link href="/" className="btn-outline">Terug naar home</Link>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="card p-10 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-forest-700" />
        <h2 className="mt-4 font-display text-2xl font-bold text-forest-900">Aanmelden is gesloten</h2>
        <p className="mx-auto mt-2 max-w-md text-forest-900/65">{closedMessage}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-8 p-6 sm:p-10">
      {/* Honeypot */}
      <div className="absolute -left-[9999px]" aria-hidden>
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <fieldset className="space-y-5">
        <legend className="font-display text-xl font-bold text-forest-900">1. Jouw gegevens</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="firstName">Voornaam</label>
            <input id="firstName" name="firstName" className="input" autoComplete="given-name" maxLength={60} aria-invalid={!!errors.firstName} />
            {errors.firstName && <p className="mt-1.5 text-sm text-red-600">{errors.firstName}</p>}
          </div>
          <div>
            <label className="label" htmlFor="lastName">Achternaam</label>
            <input id="lastName" name="lastName" className="input" autoComplete="family-name" maxLength={80} aria-invalid={!!errors.lastName} />
            {errors.lastName && <p className="mt-1.5 text-sm text-red-600">{errors.lastName}</p>}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="email">E-mailadres</label>
          <input id="email" name="email" type="email" inputMode="email" className="input" autoComplete="email" maxLength={254} aria-invalid={!!errors.email} />
          {errors.email && <p className="mt-1.5 text-sm text-red-600">{errors.email}</p>}
          <p className="mt-1.5 text-xs text-forest-900/50">Hier ontvang je je bevestiging en later je certificaat.</p>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-display text-xl font-bold text-forest-900">2. Jouw OV-foto</legend>
        {preview ? (
          <div className="overflow-hidden rounded-3xl border border-forest-900/10 bg-mist">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Voorbeeld van je geselecteerde foto" className="max-h-96 w-full object-contain" />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest-900/10 bg-white p-4">
              <p className="truncate text-sm text-forest-900/70">{file?.name} · {((file?.size ?? 0) / 1024 / 1024).toFixed(1)} MB</p>
              <div className="flex gap-2">
                <button type="button" onClick={() => inputRef.current?.click()} className="btn-outline !px-4 !py-2"><RefreshCw className="h-4 w-4" /> Vervangen</button>
                <button type="button" onClick={removePhoto} className="btn-outline !px-4 !py-2 text-red-600"><Trash2 className="h-4 w-4" /> Verwijderen</button>
              </div>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files[0]); }}
            className={`flex w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed px-6 py-14 text-center transition hover:border-forest-700 hover:bg-lime-soft/20 ${errors.photo ? "border-red-400" : "border-forest-900/20"}`}
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-900 text-lime-glow"><ImagePlus className="h-7 w-7" /></span>
            <span className="font-display text-lg font-bold text-forest-900">Kies of maak een foto</span>
            <span className="text-sm text-forest-900/55">JPG, PNG of WEBP · maximaal 5 MB</span>
          </button>
        )}
        <input ref={inputRef} type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        {errors.photo && <p className="text-sm text-red-600">{errors.photo}</p>}
        <p className="text-xs text-forest-900/50">Je foto wordt privé opgeslagen en alleen gebruikt om je deelname te controleren. Locatiegegevens worden automatisch verwijderd.</p>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-display text-xl font-bold text-forest-900">3. Bevestigen</legend>
        <Check name="ageConfirmed" error={errors.ageConfirmed}>Ik ben <b>16 jaar of ouder</b>.</Check>
        <Check name="participationConfirmed" error={errors.participationConfirmed}>Ik heb meegedaan aan de <b>Green Friday OV-challenge</b> en de foto is van mijn eigen deelname.</Check>
        <Check name="privacyAccepted" error={errors.privacyAccepted}>
          Ik ga akkoord met de <Link href="/privacy" target="_blank" className="font-semibold underline">privacyverklaring</Link> en de verwerking van mijn inzending voor deze campagne.
        </Check>
        <Check name="pledgeTermsAccepted" error={errors.pledgeTermsAccepted}>Ik begrijp dat er <b>pas een boom wordt toegezegd na goedkeuring en bevestiging</b>, en dat het planten later gebeurt.</Check>
        <Check name="photoMarketingConsent">
          <span className="text-forest-900/60">Optioneel:</span> Green Friday mag mijn foto gebruiken voor promotie van de campagne (bijv. social media). Je kunt deze toestemming altijd intrekken.
        </Check>
      </fieldset>

      {formError && (
        <div role="alert" className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
        </div>
      )}

      <button type="submit" disabled={submitting} className="btn-primary w-full !py-4 !text-base">
        {submitting ? <><Loader2 className="h-5 w-5 animate-spin" /> Bezig met versturen…</> : <><Send className="h-5 w-5" /> VERSTUUR MIJN DEELNAME</>}
      </button>
    </form>
  );
}
