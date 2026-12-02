import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { ImpactDashboard } from "@/components/site/ImpactDashboard";
import { RegistrationForm } from "@/components/forms/RegistrationForm";
import { fetchPublicStats } from "@/lib/stats";

export const metadata: Metadata = { title: "Doe mee", description: "Upload je OV-foto en laat een boom namens jou toezeggen." };
export const dynamic = "force-dynamic";

export default async function MeedoenPage() {
  const stats = await fetchPublicStats();
  const state = stats?.campaign_status;
  const open = !stats || state === "active";
  const closedMessage =
    state === "closed" ? "Deze campagne is afgelopen. Bedankt aan iedereen die heeft meegedaan!" : "De campagne is tijdelijk gepauzeerd. Kom snel terug.";

  return (
    <>
      <SiteHeader />
      <main className="bg-mist">
        <section className="relative overflow-hidden bg-forest-950 pb-36 pt-32 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(800px_400px_at_80%_0%,rgba(163,230,53,0.18),transparent_60%)]" />
          <div className="container-gf relative">
            <p className="eyebrow !text-lime-glow">Jouw reis. Jouw impact.</p>
            <h1 className="mt-4 font-display text-[clamp(2.5rem,8vw,6rem)] font-bold leading-[0.95] tracking-tight">
              JOUW REIS<br />MAAKT VERSCHIL.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-white/70">Upload een foto van je OV-reis. Na goedkeuring zeggen we een boom namens jou toe.</p>
          </div>
        </section>
        <div className="container-gf relative -mt-24 grid gap-8 pb-24 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          <div className="lg:sticky lg:top-24">
            <div className="rounded-[2rem] bg-forest-950 p-2"><ImpactDashboard initial={stats} variant="compact" /></div>
          </div>
          <RegistrationForm open={open} closedMessage={closedMessage} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
