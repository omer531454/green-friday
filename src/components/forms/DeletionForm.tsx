"use client";
import { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";

export function DeletionForm() {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setState("sending");
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/deletion-request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) {
      setError(json.error ?? "Er ging iets mis. Probeer het later opnieuw.");
      setState("idle");
      return;
    }
    setState("done");
  }

  if (state === "done") {
    return (
      <div className="card p-10 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-forest-700" />
        <h2 className="mt-4 font-display text-2xl font-bold text-forest-900">Verzoek ontvangen</h2>
        <p className="mx-auto mt-2 max-w-md text-forest-900/65">Als we gegevens van dit e-mailadres hebben, verwijderen we die zo snel mogelijk (uiterlijk binnen één maand).</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-8 sm:p-10">
      <div>
        <label className="label" htmlFor="email">E-mailadres waarmee je je hebt aangemeld</label>
        <input id="email" name="email" type="email" required className="input" maxLength={254} />
      </div>
      <div>
        <label className="label" htmlFor="reference">Referentienummer (optioneel)</label>
        <input id="reference" name="reference" className="input" placeholder="GF-XXXXXXXX" maxLength={20} />
      </div>
      <div>
        <label className="label" htmlFor="message">Toelichting (optioneel)</label>
        <textarea id="message" name="message" rows={4} className="input" maxLength={1000} placeholder="Bijvoorbeeld: alleen mijn toestemming voor promotie intrekken." />
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="btn-dark w-full" disabled={state === "sending"}>
        {state === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Verzoek indienen
      </button>
    </form>
  );
}
