import Link from "next/link";
import { LayoutDashboard, Settings, QrCode, ShieldCheck, LogOut, ExternalLink } from "lucide-react";
import { LogoMark } from "@/components/site/Logo";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/instellingen", label: "Campagne", icon: Settings },
  { href: "/admin/qr", label: "QR-code", icon: QrCode },
  { href: "/admin/privacy", label: "Privacyverzoeken", icon: ShieldCheck },
];

export function AdminShell({ email, children }: { email: string; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-mist lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="flex flex-col bg-forest-950 text-white lg:sticky lg:top-0 lg:h-dvh">
        <div className="flex items-center gap-2.5 px-6 py-6">
          <LogoMark className="h-8 w-8" />
          <span className="font-display font-bold tracking-[0.15em]">GREEN <span className="text-lime-glow">FRIDAY</span></span>
        </div>
        <p className="px-6 text-[10px] font-bold uppercase tracking-[0.25em] text-white/35">Beheer</p>
        <nav className="flex gap-1 overflow-x-auto px-3 py-3 lg:flex-col">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/75 transition hover:bg-white/10 hover:text-white">
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
          <Link href="/" target="_blank" className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/50 hover:bg-white/10 hover:text-white">
            <ExternalLink className="h-4 w-4" /> Website
          </Link>
        </nav>
        <div className="mt-auto hidden border-t border-white/10 p-4 lg:block">
          <p className="truncate text-xs text-white/50">{email}</p>
          <form action="/auth/signout" method="post">
            <button className="mt-2 flex items-center gap-2 text-sm text-white/70 hover:text-white"><LogOut className="h-4 w-4" /> Uitloggen</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0">
        <div className="flex items-center justify-end border-b border-forest-900/10 bg-white px-4 py-2 lg:hidden">
          <form action="/auth/signout" method="post"><button className="flex items-center gap-2 text-sm text-forest-900/70"><LogOut className="h-4 w-4" /> Uitloggen</button></form>
        </div>
        <div className="mx-auto max-w-7xl p-4 sm:p-8">{children}</div>
      </div>
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = "default" }: { label: string; value: number; icon: React.ComponentType<{ className?: string }>; tone?: "default" | "warn" | "good" | "bad" }) {
  const tones = { default: "bg-forest-900 text-lime-glow", warn: "bg-amber-100 text-amber-700", good: "bg-lime-soft text-forest-800", bad: "bg-red-50 text-red-600" };
  return (
    <div className="card p-5">
      <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-5 w-5" /></span>
      <p className="mt-4 font-display text-3xl font-bold text-forest-900 tabular-nums">{value}</p>
      <p className="text-sm text-forest-900/60">{label}</p>
    </div>
  );
}

const BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  approved: "bg-lime-soft text-forest-800",
  rejected: "bg-red-100 text-red-700",
  pledged: "bg-sky-100 text-sky-800",
  planted: "bg-forest-900 text-lime-glow",
  none: "bg-forest-900/5 text-forest-900/50",
};
const LABEL: Record<string, string> = {
  pending: "In afwachting", approved: "Goedgekeurd", rejected: "Afgewezen", pledged: "Toegezegd", planted: "Geplant", none: "—",
};
export function Badge({ value }: { value: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${BADGE[value] ?? BADGE.none}`}>{LABEL[value] ?? value}</span>;
}
