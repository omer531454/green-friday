/**
 * Offline smoke test for server-side building blocks (no external credentials needed).
 * Run: npm run test:smoke
 */
import { writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";
import QRCode from "qrcode";
import { sanitizeImage, ImageValidationError } from "../src/lib/image";
import { renderCertificatePdf } from "../src/lib/pdf/certificate";
import { registrationReceivedEmail, pledgeConfirmedEmail, treePlantedEmail } from "../src/lib/email/templates";
import { registrationSchema, plantingSchema } from "../src/lib/validation";
import { computeProgress } from "../src/lib/types";

let failures = 0;
function check(name: string, cond: boolean) {
  console.log(`${cond ? "✓" : "✗"} ${name}`);
  if (!cond) failures++;
}
const out = process.env.SMOKE_OUT ?? "./.smoke";
mkdirSync(out, { recursive: true });

async function main() {
  // 1. EXIF removal: create a JPEG with GPS-like EXIF metadata, then sanitize.
  const withExif = await sharp({ create: { width: 800, height: 600, channels: 3, background: "#2f7d32" } })
    .jpeg()
    .withMetadata({ exif: { IFD0: { Copyright: "secret", Artist: "Tester" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "52/1 5/1 0/1" } } })
    .toBuffer();
  check("test image has EXIF before sanitizing", !!(await sharp(withExif).metadata()).exif);
  const clean = await sanitizeImage(withExif);
  const meta = await sharp(clean.buffer).metadata();
  check("EXIF removed after sanitizing", !meta.exif && !meta.xmp && !meta.iptc);
  check("output is JPEG", meta.format === "jpeg");

  const png = await sharp({ create: { width: 10, height: 10, channels: 4, background: "#fff" } }).png().toBuffer();
  check("PNG accepted", (await sanitizeImage(png)).contentType === "image/jpeg");
  let rejected = false;
  try { await sanitizeImage(Buffer.from("<?php echo 'not an image'; ?>")); } catch (e) { rejected = e instanceof ImageValidationError; }
  check("non-image disguised upload rejected", rejected);
  const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#fff" } }).gif().toBuffer();
  rejected = false;
  try { await sanitizeImage(gif); } catch (e) { rejected = e instanceof ImageValidationError; }
  check("GIF rejected (only JPG/PNG/WEBP)", rejected);

  // 2. Validation
  const ok = registrationSchema.safeParse({ firstName: "  Fatima ", lastName: "El Amrani", email: "FATIMA@Example.nl ", ageConfirmed: "on", participationConfirmed: "on", privacyAccepted: "on", pledgeTermsAccepted: "on", photoMarketingConsent: null });
  check("valid registration parses + normalizes email", ok.success && ok.data.email === "fatima@example.nl" && ok.data.firstName === "Fatima" && ok.data.photoMarketingConsent === false);
  const bad = registrationSchema.safeParse({ firstName: "<script>", lastName: "x", email: "nope", ageConfirmed: null, participationConfirmed: "on", privacyAccepted: "on", pledgeTermsAccepted: "on" });
  check("invalid registration rejected (age/email)", !bad.success && bad.error.issues.some((i) => i.path[0] === "ageConfirmed") && bad.error.issues.some((i) => i.path[0] === "email"));
  check("planting requires confirmation", !plantingSchema.safeParse({ plantedAt: "2026-11-30", location: "", project: "Proj", confirm: null }).success);

  // 3. Progress never exceeds 100%
  check("progress 67/100 = 67%", computeProgress({ trees_pledged: 67, campaign_goal: 100 }) === 67);
  check("progress capped at 100%", computeProgress({ trees_pledged: 250, campaign_goal: 100 }) === 100);

  // 4. Emails are Dutch, escaped
  const e1 = registrationReceivedEmail("<b>Sam</b>", "GF-ABC12345", "https://greenfriday.example");
  check("email 1 subject", e1.subject === "Je Green Friday-deelname is ontvangen!");
  check("email 1 escapes HTML in name", e1.html.includes("&lt;b&gt;Sam") && !e1.html.includes("<b>Sam</b>"));
  check("email 2 subject", pledgeConfirmedEmail("Sam", "GF-1", "").subject === "Er wordt een boom namens jou geplant! 🌳");
  const e3 = treePlantedEmail("Sam", { certificateNumber: "GFC-2026-00001", plantedAt: "30 november 2026", project: "Bomen voor Utrecht", location: "Utrecht" }, "");
  check("email 3 subject", e3.subject === "Jouw boom is geplant! 🌳");
  writeFileSync(`${out}/email-1.html`, e1.html);
  writeFileSync(`${out}/email-2.html`, pledgeConfirmedEmail("Sam", "GF-ABC12345", "https://greenfriday.example").html);
  writeFileSync(`${out}/email-3.html`, e3.html);

  // 5. PDF certificate
  const photo = await sharp({ create: { width: 600, height: 420, channels: 3, background: "#3f6212" } }).jpeg().toBuffer();
  const pdf = await renderCertificatePdf({
    fullName: "Sam de Jong", certificateNumber: "GFC-2026-00001", plantedAt: "30 november 2026",
    project: "Bomen voor Utrecht", location: "Amelisweerd, Utrecht", campaignName: "Green Friday",
    photoDataUri: `data:image/jpeg;base64,${photo.toString("base64")}`,
  });
  check("PDF generated", pdf.subarray(0, 5).toString() === "%PDF-" && pdf.length > 5000);
  writeFileSync(`${out}/certificate.pdf`, pdf);

  // 6. QR
  const svg = await QRCode.toString("https://greenfriday.example/meedoen", { type: "svg" });
  check("QR SVG generated", svg.startsWith("<svg"));

  console.log(failures ? `\n${failures} check(s) failed` : "\nAll smoke checks passed");
  process.exit(failures ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
