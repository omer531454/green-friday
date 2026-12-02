import { z } from "zod";

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Strip control characters and collapse whitespace. */
export function sanitizeText(v: string) {
  return v.normalize("NFKC").replace(/[\u0000-\u001F\u007F<>]/g, "").replace(/\s+/g, " ").trim();
}

const name = (max: number) =>
  z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(1, "Dit veld is verplicht.")
        .max(max, `Maximaal ${max} tekens.`)
        .regex(/^[\p{L}\p{M}' .-]+$/u, "Gebruik alleen letters, spaties, ' of -."),
    );

const yes = (msg: string) =>
  z.preprocess((v) => v === "on" || v === "true" || v === true, z.literal(true, { errorMap: () => ({ message: msg }) }));

export const registrationSchema = z.object({
  firstName: name(60),
  lastName: name(80),
  email: z
    .string()
    .transform((v) => v.trim().toLowerCase())
    .pipe(z.string().email("Vul een geldig e-mailadres in.").max(254)),
  ageConfirmed: yes("Je moet 16 jaar of ouder zijn om mee te doen."),
  participationConfirmed: yes("Bevestig dat je hebt meegedaan aan de OV-challenge."),
  privacyAccepted: yes("Ga akkoord met de privacyverklaring."),
  pledgeTermsAccepted: yes("Bevestig dat je de voorwaarden voor de boomtoezegging begrijpt."),
  photoMarketingConsent: z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean()),
});
export type RegistrationInput = z.infer<typeof registrationSchema>;

export const settingsSchema = z
  .object({
    campaign_name: z.string().transform(sanitizeText).pipe(z.string().min(2).max(80)),
    campaign_description: z.string().transform(sanitizeText).pipe(z.string().max(500)),
    campaign_goal: z.coerce.number().int().min(1).max(1_000_000),
    max_tree_pledges: z.coerce.number().int().min(0).max(1_000_000),
    campaign_status: z.enum(["draft", "active", "paused", "closed"]),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().or(z.literal("").transform(() => null)),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().or(z.literal("").transform(() => null)),
    default_planting_project: z.string().transform(sanitizeText).pipe(z.string().max(120)),
    retention_days: z.coerce.number().int().min(30).max(3650),
  })
  .refine((s) => !s.start_date || !s.end_date || s.end_date >= s.start_date, {
    message: "De einddatum moet na de startdatum liggen.",
    path: ["end_date"],
  });

export const plantingSchema = z.object({
  plantedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Vul een geldige plantdatum in."),
  location: z.string().transform(sanitizeText).pipe(z.string().max(160)),
  project: z.string().transform(sanitizeText).pipe(z.string().min(2, "Vul het plantproject in.").max(120)),
  confirm: yes("Bevestig dat de boom daadwerkelijk is geplant."),
});

export const deletionSchema = z.object({
  email: z.string().transform((v) => v.trim().toLowerCase()).pipe(z.string().email("Vul een geldig e-mailadres in.").max(254)),
  reference: z.string().transform(sanitizeText).pipe(z.string().max(20)).optional(),
  message: z.string().transform(sanitizeText).pipe(z.string().max(1000)).optional(),
});
