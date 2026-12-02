import Link from "next/link";
import { ArrowRight, BarChart3, Camera, CheckCircle2, ScanLine, TrainFront, TreePine, Award, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { HeroScene } from "@/components/site/HeroScene";
import { ImpactDashboard } from "@/components/site/ImpactDashboard";
import { Faq } from "@/components/site/Faq";
import { fetchPublicStats } from "@/lib/stats";

export const revalidate = 30;

const STEPS = [
  { icon: TrainFront, title: "Laat de auto staan", text: "Reis met trein, tram, bus of metro in plaats van met de auto." },
  { icon: Camera, title: "Maak je foto", text: "Leg je OV-moment vast. Een selfie op het perron, in de bus — jij kiest." },
  { icon: ScanLine, title: "Scan & upload", text: "Scan de QR-code op de poster en stuur je deelname in. Klaar in 2 minuten." },
  { icon: CheckCircle2, title: "Wij controleren", text: "Na goedkeuring wordt er een boom namens jou toegezegd." },
  { icon: TreePine, title: "De boom gaat de grond in", text: "In het plantseizoen wordt jouw boom echt geplant en vastgelegd." },
  { icon: Award, title: "Jouw certificaat", text: "Je ontvangt een persoonlijk Certificate of Impact per e-mail." },
];

export default async function HomePage() {
  const stats = await fetchPublicStats();
  return (
    <>
      <SiteHeader />
      <main>
        {/* HERO */}
        <section id="home" className="relative isolate flex min-h-[92svh] items-center overflow-hidden bg-forest-950 pb-44 pt-32 text-white">
          <HeroScene />
          <div className="container-gf relative">
            <div className="max-w-4xl">
              <p className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-lime-glow/30 bg-lime-glow/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-lime-glow">
                <span className="h-1.5 w-1.5 rounded-full bg-lime-glow" /> Skip the car. Plant a tree.
              </p>
              <h1 className="mt-6 animate-fade-up font-display text-[clamp(2.75rem,9vw,7.5rem)] font-bold leading-[0.92] tracking-tight [animation-delay:80ms]">
                BLACK FRIDAY?
                <br />
                <span className="bg-gradient-to-r from-lime-glow via-lime-soft to-white bg-clip-text text-transparent">MAKE IT GREEN.</span>
              </h1>
              <p className="mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-white/75 [animation-delay:160ms] sm:text-xl">
                Laat de auto staan. Pak het OV. Maak impact. Samen planten we bomen voor een groenere toekomst.
              </p>
              <div className="mt-10 flex animate-fade-up flex-col gap-3 [animation-delay:240ms] sm:flex-row">
                <Link href="/meedoen" className="btn-primary !px-8 !py-4 !text-base">
                  DOE MEE <ArrowRight className="h-5 w-5" />
                </Link>
                <Link href="#impact" className="btn-ghost !px-8 !py-4 !text-base">
                  <BarChart3 className="h-5 w-5" /> BEKIJK ONZE IMPACT
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* IMPACT */}
        <section id="impact" className="relative scroll-mt-24 bg-forest-950 pb-24">
          <div className="container-gf relative">
            <ImpactDashboard initial={stats} />
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section id="hoe-werkt-het" className="scroll-mt-20 py-24 sm:py-32">
          <div className="container-gf">
            <div className="max-w-2xl">
              <p className="eyebrow">Hoe werkt het?</p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-forest-900 sm:text-6xl">Van perron tot plantseizoen.</h2>
              <p className="mt-4 text-lg text-forest-900/65">Zes stappen. Volledig transparant. Geen boom wordt geclaimd voordat hij echt in de grond staat.</p>
            </div>
            <ol className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="card group relative overflow-hidden p-7 transition duration-300 hover:-translate-y-1">
                  <span className="absolute right-6 top-5 font-display text-6xl font-bold text-forest-900/[0.05]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-forest-900 text-lime-glow transition group-hover:bg-lime-glow group-hover:text-forest-900">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-6 font-display text-xl font-bold text-forest-900">{title}</h3>
                  <p className="mt-2 leading-relaxed text-forest-900/65">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* TRUST */}
        <section className="pb-24">
          <div className="container-gf">
            <div className="grid overflow-hidden rounded-[2rem] bg-forest-900 text-white lg:grid-cols-2">
              <div className="p-8 sm:p-14">
                <p className="text-xs font-bold uppercase tracking-[0.25em] text-lime-glow">Eerlijke impact</p>
                <h2 className="mt-3 font-display text-3xl font-bold sm:text-5xl">Toegezegd is niet hetzelfde als geplant.</h2>
                <p className="mt-5 leading-relaxed text-white/70">
                  Daarom laten we beide getallen apart zien. Een boom wordt pas als &lsquo;toegezegd&rsquo; geteld als er financiering of plantcapaciteit is bevestigd. En pas als &lsquo;geplant&rsquo; als er bewijs van de planting is vastgelegd.
                </p>
              </div>
              <ul className="grid gap-px bg-white/10 sm:grid-cols-2">
                {[
                  ["Gecontroleerd", "Elke inzending wordt handmatig beoordeeld."],
                  ["Privé", "Foto's worden niet gepubliceerd zonder toestemming."],
                  ["Geverifieerd", "Plantingen worden met datum en project vastgelegd."],
                  ["Persoonlijk", "Je ontvangt je eigen genummerde certificaat."],
                ].map(([t, d]) => (
                  <li key={t} className="bg-forest-900 p-8">
                    <ShieldCheck className="h-6 w-6 text-lime-glow" />
                    <p className="mt-4 font-display text-lg font-bold">{t}</p>
                    <p className="mt-1 text-sm text-white/60">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 pb-24 sm:pb-32">
          <div className="container-gf grid gap-12 lg:grid-cols-[1fr_2fr]">
            <div>
              <p className="eyebrow">Veelgestelde vragen</p>
              <h2 className="mt-3 font-display text-4xl font-bold tracking-tight text-forest-900 sm:text-5xl">Nog vragen?</h2>
              <p className="mt-4 text-forest-900/65">Alles wat je moet weten voordat je meedoet.</p>
            </div>
            <Faq />
          </div>
        </section>

        {/* CTA */}
        <section className="pb-24">
          <div className="container-gf">
            <div className="relative overflow-hidden rounded-[2rem] bg-lime-glow p-10 text-forest-950 sm:p-16">
              <div className="absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/30 blur-2xl" />
              <p className="relative font-display text-sm font-bold uppercase tracking-[0.25em]">Jouw reis. Jouw impact.</p>
              <h2 className="relative mt-3 max-w-3xl font-display text-4xl font-bold leading-tight sm:text-6xl">Klaar om jouw boom te verdienen?</h2>
              <Link href="/meedoen" className="btn-dark relative mt-8 !px-8 !py-4 !text-base">
                DOE MEE <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
