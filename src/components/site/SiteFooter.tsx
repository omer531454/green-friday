import Link from "next/link";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="bg-forest-950 text-white/70">
      <div className="container-gf grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed">
            Skip the car. Plant a tree. Een jongereninitiatief van Omer Ozdemir en Bilal El Issati.
          </p>
          <p className="mt-2 font-display text-sm font-bold text-lime-glow">Jouw reis. Jouw impact.</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-white/40">Campagne</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/meedoen">Doe mee</Link></li>
            <li><Link className="hover:text-white" href="/#hoe-werkt-het">Hoe werkt het?</Link></li>
            <li><Link className="hover:text-white" href="/#impact">Onze impact</Link></li>
            <li><Link className="hover:text-white" href="/#faq">Veelgestelde vragen</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-white/40">Privacy</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="hover:text-white" href="/privacy">Privacyverklaring</Link></li>
            <li><Link className="hover:text-white" href="/verwijderen">Gegevens laten verwijderen</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-gf flex flex-col gap-2 py-6 text-xs text-white/40 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} Green Friday</span>
          <span>Gemaakt door Omer Ozdemir &amp; Bilal El Issati</span>
        </div>
      </div>
    </footer>
  );
}
