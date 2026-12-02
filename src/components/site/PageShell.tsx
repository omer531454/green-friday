import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";

export function PageShell({ eyebrow, title, intro, children }: { eyebrow: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="bg-mist">
        <section className="bg-forest-950 pb-20 pt-32 text-white">
          <div className="container-gf">
            <p className="eyebrow !text-lime-glow">{eyebrow}</p>
            <h1 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-6xl">{title}</h1>
            {intro && <p className="mt-4 max-w-2xl text-lg text-white/70">{intro}</p>}
          </div>
        </section>
        <div className="container-gf py-16">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}
