import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { createClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

export const metadata: Metadata = { title: "Privacyverklaring" };
export const revalidate = 300;

async function retentionDays() {
  if (!isSupabaseConfigured()) return 365;
  const sb = createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, { auth: { persistSession: false } });
  const { data } = await sb.from("campaign_settings").select("retention_days").eq("id", 1).maybeSingle();
  return data?.retention_days ?? 365;
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-10 font-display text-2xl font-bold text-forest-900 first:mt-0">{children}</h2>;
}

export default async function PrivacyPage() {
  const days = await retentionDays();
  return (
    <PageShell eyebrow="Privacy" title="Privacyverklaring" intro="Hoe Green Friday omgaat met jouw gegevens. In gewone taal.">
      <article className="card mx-auto max-w-3xl space-y-4 p-8 leading-relaxed text-forest-900/80 sm:p-12 [&_li]:ml-5 [&_li]:list-disc">
        <H>Wie zijn wij?</H>
        <p>Green Friday is een jongereninitiatief van Omer Ozdemir en Bilal El Issati. Wij zijn verantwoordelijk voor de verwerking van de gegevens die je via deze website deelt.</p>

        <H>Welke gegevens verzamelen we?</H>
        <ul>
          <li>Voornaam en achternaam — voor je certificaat.</li>
          <li>E-mailadres — om je bevestigingen en je certificaat te sturen.</li>
          <li>Bevestiging dat je 16 jaar of ouder bent (we vragen niet naar je geboortedatum).</li>
          <li>Eén foto van je deelname — om te controleren dat je hebt meegedaan.</li>
          <li>Je toestemmingen en het tijdstip van aanmelding.</li>
        </ul>
        <p>We verzamelen <b>geen precieze locatiegegevens</b>. Locatie- en cameragegevens (EXIF) worden automatisch uit je foto verwijderd voordat deze wordt opgeslagen. Om misbruik te voorkomen verwerken we kortstondig een versleutelde (gehashte) versie van je IP-adres; deze wordt binnen 24 uur verwijderd.</p>

        <H>Waarom verzamelen we deze gegevens?</H>
        <ul>
          <li>Om je deelname te beoordelen en een boom namens jou toe te zeggen.</li>
          <li>Om je per e-mail op de hoogte te houden over je deelname en de planting.</li>
          <li>Om een persoonlijk certificaat te maken.</li>
          <li>Om geanonimiseerde, totale statistieken te tonen (bijvoorbeeld het aantal bomen). Hierin staan nooit namen, e-mailadressen of foto&rsquo;s.</li>
        </ul>
        <p>De grondslag is jouw toestemming, die je geeft bij het aanmelden. Je kunt je toestemming altijd intrekken.</p>

        <H>Je foto</H>
        <p>Je foto wordt opgeslagen in een afgeschermde opslag en is alleen zichtbaar voor beheerders van de campagne. We publiceren je foto <b>niet</b>, tenzij je daar apart toestemming voor geeft. Die toestemming is optioneel en kun je altijd intrekken.</p>

        <H>Hoe lang bewaren we je gegevens?</H>
        <p>We bewaren je gegevens maximaal <b>{days} dagen</b> na afloop van de campagne, of korter als ze niet meer nodig zijn. Daarna worden ze verwijderd.</p>

        <H>Met wie delen we gegevens?</H>
        <p>We verkopen je gegevens nooit. We gebruiken technische dienstverleners om de website te laten werken: Supabase (database en opslag) en Resend (verzenden van e-mail). Zij verwerken gegevens alleen in onze opdracht.</p>

        <H>Jonge deelnemers</H>
        <p>Deelname is mogelijk vanaf 16 jaar. We vragen alleen wat echt nodig is en sturen geen marketingmails.</p>

        <H>Jouw rechten</H>
        <p>Je hebt het recht om je gegevens in te zien, te laten corrigeren of te laten verwijderen, en om je toestemming in te trekken. Dien een verzoek in via <Link href="/verwijderen" className="font-semibold text-forest-700 underline">Gegevens laten verwijderen</Link>. Je kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens.</p>

        <H>Beveiliging</H>
        <p>Gegevens worden versleuteld verzonden (HTTPS). Toegang tot persoonsgegevens is beperkt tot geautoriseerde beheerders en wordt gelogd.</p>

        <p className="mt-10 rounded-2xl bg-mist p-4 text-sm text-forest-900/60">
          Let op: deze privacyverklaring is opgesteld als uitgangspunt voor de campagne en is nog niet juridisch getoetst. Laat haar vóór lancering controleren en vul de contactgegevens van de verantwoordelijke aan.
        </p>
      </article>
    </PageShell>
  );
}
