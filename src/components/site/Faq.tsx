import { Plus } from "lucide-react";

const FAQ = [
  { q: "Wat is Green Friday?", a: "Green Friday is een campagne voor jongeren van 16 tot 25 jaar. In plaats van met de auto te reizen, pak je het openbaar vervoer. Voor elke goedgekeurde deelname zeggen we een boom namens jou toe." },
  { q: "Hoe doe ik mee?", a: "Reis met de trein, tram, bus of metro, maak een foto van je OV-moment, scan de QR-code of ga naar de pagina Meedoen en vul het formulier in. Dat duurt minder dan twee minuten." },
  { q: "Wordt er direct een boom geplant als ik me aanmeld?", a: "Nee. We controleren eerst je inzending. Na goedkeuring wordt er een boom namens jou toegezegd zodra er financiering of plantcapaciteit beschikbaar is. Pas als de boom echt in de grond staat en dit is vastgelegd, ontvang je je certificaat." },
  { q: "Wanneer ontvang ik mijn certificaat?", a: "Bomen worden geplant in het plantseizoen (meestal tussen november en maart). Zodra jouw boom geplant is, sturen we je persoonlijke PDF-certificaat per e-mail." },
  { q: "Wat gebeurt er met mijn foto?", a: "Je foto wordt privé opgeslagen en alleen door het campagneteam bekeken om je deelname te controleren. Locatiegegevens (EXIF) worden verwijderd. We publiceren je foto nooit zonder jouw aparte toestemming." },
  { q: "Hoe oud moet ik zijn?", a: "Je moet minimaal 16 jaar oud zijn om mee te doen." },
  { q: "Kan ik mijn gegevens laten verwijderen?", a: "Ja. Via de pagina 'Gegevens laten verwijderen' kun je op elk moment een verzoek indienen. We verwijderen dan je gegevens en foto." },
];

export function Faq() {
  return (
    <div className="divide-y divide-forest-900/10 overflow-hidden rounded-3xl border border-forest-900/10 bg-white">
      {FAQ.map((f) => (
        <details key={f.q} className="group p-6 open:bg-mist/60 sm:p-7">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 font-display text-lg font-bold text-forest-900 [&::-webkit-details-marker]:hidden">
            {f.q}
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mist transition group-open:rotate-45 group-open:bg-lime-glow">
              <Plus className="h-4 w-4" />
            </span>
          </summary>
          <p className="mt-3 max-w-3xl leading-relaxed text-forest-900/70">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
