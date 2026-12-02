import { requireAdmin } from "@/lib/admin";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { AlertTriangle, Download, CheckCircle2 } from "lucide-react";
import { qrTarget } from "@/lib/qr";

export default async function QrPage() {
  await requireAdmin();
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const { url, isProduction } = qrTarget(origin);
  const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "H", margin: 2, color: { dark: "#0b2a1a", light: "#ffffff" } });

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Campagnemateriaal</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-forest-900">QR-code</h1>
      </div>
      {isProduction ? (
        <p className="flex items-center gap-2 rounded-2xl border border-lime-glow bg-lime-soft/40 p-4 text-sm text-forest-900">
          <CheckCircle2 className="h-4 w-4" /> Productie-QR-code: verwijst naar <b>{url}</b>.
        </p>
      ) : (
        <p className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><b>VOORBEELD — niet printen.</b> NEXT_PUBLIC_SITE_URL is niet ingesteld op een https-productiedomein. Deze code verwijst naar {url}. Genereer de code opnieuw na deployment.</span>
        </p>
      )}
      <div className="card grid gap-8 p-6 sm:p-10 md:grid-cols-[320px_1fr] md:items-center">
        <div className={`relative rounded-3xl border border-forest-900/10 bg-white p-4 ${isProduction ? "" : "opacity-80"}`}>
          <div className="[&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          {!isProduction && <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 rotate-[-12deg] bg-amber-400/90 py-1 text-center text-sm font-bold tracking-widest text-amber-950">PREVIEW</span>}
        </div>
        <div className="space-y-4">
          <p className="text-sm text-forest-900/60">Doel-URL</p>
          <p className="break-all font-mono text-lg font-bold text-forest-900">{url}</p>
          <div className="flex flex-wrap gap-3">
            <a className="btn-dark" href="/api/admin/qr?format=png"><Download className="h-4 w-4" /> Download PNG (2048px)</a>
            <a className="btn-outline" href="/api/admin/qr?format=svg"><Download className="h-4 w-4" /> Download SVG</a>
          </div>
          <p className="text-xs text-forest-900/50">Foutcorrectie niveau H: blijft scanbaar bij kleine beschadiging of een logo in het midden.</p>
        </div>
      </div>
    </div>
  );
}
