const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string, siteUrl: string) {
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;background:#f2f5ef;font-family:Helvetica,Arial,sans-serif;color:#0b1f14">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5ef;padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:20px;overflow:hidden">
<tr><td style="background:#0b2a1a;padding:28px 32px">
  <div style="font-size:22px;font-weight:800;letter-spacing:2px;color:#ffffff">GREEN <span style="color:#a3e635">FRIDAY</span></div>
  <div style="font-size:13px;color:#a7c4b0;margin-top:4px">Skip the car. Plant a tree.</div>
</td></tr>
<tr><td style="padding:32px;font-size:16px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:20px 32px;background:#f7faf5;font-size:12px;color:#5b6b60;line-height:1.5">
  Je ontvangt deze e-mail omdat je hebt deelgenomen aan Green Friday.
  ${siteUrl ? `Vragen of je gegevens laten verwijderen? Ga naar <a href="${esc(siteUrl)}/verwijderen" style="color:#166534">${esc(siteUrl.replace(/^https?:\/\//, ""))}/verwijderen</a>.` : ""}
</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (t: string) => `<p style="margin:0 0 16px">${t}</p>`;
const pill = (t: string) =>
  `<div style="display:inline-block;background:#ecfccb;color:#166534;border-radius:999px;padding:8px 16px;font-weight:700;font-size:14px;margin:4px 0 20px">${t}</div>`;

export function registrationReceivedEmail(firstName: string, reference: string, siteUrl: string) {
  const subject = "Je Green Friday-deelname is ontvangen!";
  const fn = esc(firstName);
  const html = layout(
    subject,
    [
      p(`Hallo ${fn},`),
      p("Bedankt voor je deelname aan Green Friday!"),
      p("We hebben je inzending ontvangen en gaan deze controleren."),
      p("Zodra je deelname is goedgekeurd, ontvang je van ons een bevestiging dat er een boom namens jou wordt toegezegd."),
      pill(`Referentie: ${esc(reference)}`),
      p("Samen maken we impact!"),
      p("<strong>Team Green Friday</strong>"),
    ].join(""),
    siteUrl,
  );
  const text = `Hallo ${firstName},

Bedankt voor je deelname aan Green Friday!

We hebben je inzending ontvangen en gaan deze controleren.

Zodra je deelname is goedgekeurd, ontvang je van ons een bevestiging dat er een boom namens jou wordt toegezegd.

Referentie: ${reference}

Samen maken we impact!

Team Green Friday`;
  return { subject, html, text };
}

export function pledgeConfirmedEmail(firstName: string, reference: string, siteUrl: string) {
  const subject = "Er wordt een boom namens jou geplant! 🌳";
  const fn = esc(firstName);
  const html = layout(
    subject,
    [
      p(`Hallo ${fn},`),
      p("Goed nieuws: je Green Friday-deelname is <strong>goedgekeurd</strong>!"),
      p("Er is <strong>één boom namens jou toegezegd</strong>. Dankzij jouw keuze voor het OV wordt er een nieuwe boom geplant."),
      pill(`Referentie: ${esc(reference)}`),
      p("Bomen worden in het plantseizoen geplant. Zodra jouw boom daadwerkelijk in de grond staat en we dat hebben gecontroleerd, ontvang je een tweede e-mail met jouw persoonlijke certificaat."),
      p("Bedankt dat je de auto liet staan!"),
      p("<strong>Team Green Friday</strong>"),
    ].join(""),
    siteUrl,
  );
  const text = `Hallo ${firstName},

Goed nieuws: je Green Friday-deelname is goedgekeurd!

Er is één boom namens jou toegezegd.
Referentie: ${reference}

Zodra jouw boom daadwerkelijk is geplant en dit is gecontroleerd, ontvang je een tweede e-mail met jouw persoonlijke certificaat.

Team Green Friday`;
  return { subject, html, text };
}

export function treePlantedEmail(
  firstName: string,
  info: { certificateNumber: string; plantedAt: string; project: string; location: string | null },
  siteUrl: string,
) {
  const subject = "Jouw boom is geplant! 🌳";
  const html = layout(
    subject,
    [
      p(`Hallo ${esc(firstName)},`),
      p("Het is zover: <strong>jouw boom is geplant!</strong>"),
      p(
        `Plantdatum: <strong>${esc(info.plantedAt)}</strong><br>Project: <strong>${esc(info.project)}</strong>` +
          (info.location ? `<br>Locatie: <strong>${esc(info.location)}</strong>` : ""),
      ),
      pill(`Certificaat ${esc(info.certificateNumber)}`),
      p("In de bijlage vind je jouw persoonlijke <strong>Certificate of Impact</strong>. Deel het gerust en daag je vrienden uit om ook mee te doen."),
      p("Jouw reis. Jouw impact."),
      p("<strong>Team Green Friday</strong>"),
    ].join(""),
    siteUrl,
  );
  const text = `Hallo ${firstName},

Jouw boom is geplant!

Plantdatum: ${info.plantedAt}
Project: ${info.project}${info.location ? `\nLocatie: ${info.location}` : ""}
Certificaatnummer: ${info.certificateNumber}

Je persoonlijke certificaat zit als PDF in de bijlage.

Team Green Friday`;
  return { subject, html, text };
}
