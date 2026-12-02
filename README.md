# GREEN FRIDAY

**Skip the car. Plant a tree.** — *Jouw reis. Jouw impact.*

A campaign platform by **Omer Ozdemir & Bilal El Issati**. Young people travel by public transport instead of by car, scan a QR code, upload a photo and register. After admin approval a tree is pledged on their behalf; once it is actually planted they receive a personal PDF certificate.

```
QR → /meedoen → live counter → photo + form → PENDING + email 1
   → admin approves → admin confirms pledge → email 2
   → admin records planting (date/project/location/evidence) → PDF certificate → email 3
```

## Stack
Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Supabase (Postgres, Auth, Storage, Realtime) · Resend · @react-pdf/renderer · sharp · zod · lucide-react · qrcode

## Folder structure
```
supabase/
  migrations/20261202000000_init.sql   schema, RLS, functions, triggers, buckets, realtime
  seed.sql                             first admin (edit the email)
  config.toml                          Supabase CLI config (local dev)
scripts/smoke-test.tsx                 offline tests: EXIF removal, validation, emails, PDF, QR
src/
  middleware.ts                        session refresh + /admin redirect
  app/
    page.tsx                           homepage (hero, live dashboard, how it works, FAQ)
    meedoen/                           QR landing page + registration
    privacy/  verwijderen/             privacy policy + deletion request
    admin/
      login/                           Supabase Auth login
      actions.ts                       server actions (approve, reject, pledge, plant, certificate, settings, delete)
      (protected)/                     dashboard, registraties/[id], instellingen, qr, privacy
    api/
      stats/                           public aggregated stats (no personal data)
      register/                        multipart registration (rate limited, validated, EXIF-stripped)
      deletion-request/
      admin/export | qr | certificate/[id]
    auth/signout/
  components/  site/ forms/ admin/ ui/
  lib/  env, admin guard, supabase clients, validation, image, rate-limit, stats, email/, pdf/, certificate
```

## Counting rules (enforced in the database)
- **Participants** = approved participants only (pending/rejected never count).
- **Trees pledged** = rows in `tree_pledges` for approved participants. A pledge is a separate admin action that requires confirming funding/capacity and is blocked above `max_tree_pledges`.
- **Trees planted** = pledges with `status = 'planted'`, which requires a planting date (not in the future), project and recording admin (DB constraint).
- Progress = `trees_pledged / campaign_goal`, capped at 100%.
- One pledge per participant (unique index), planting recorded once, certificate e-mail claimed atomically once.

Stats are kept in a single-row `campaign_stats` table maintained by triggers. It's the **only** table anonymous users can read and the only one published to Realtime, so no personal data can leak through the live counter.

## 1. Supabase setup
1. Create a project at supabase.com (EU region recommended).
2. Apply the migration, using either:
   - Supabase CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`, **or**
   - Dashboard → SQL Editor → paste and run `supabase/migrations/20261202000000_init.sql`.
3. Check: Storage shows private buckets `submissions` and `planting-evidence`; Database → Publications → `supabase_realtime` includes `campaign_stats`.
4. Authentication → Providers: keep **Email** enabled and **disable "Allow new users to sign up"** (admins are created manually).
5. Copy the Project URL, anon key and service role key into `.env.local`.

## 2. Environment variables
See `.env.example`. Only `NEXT_PUBLIC_*` values are exposed to the browser. The service role key and Resend key are used only on the server.

## 3. Resend setup
1. Create an account at resend.com → **Domains** → add your domain and set the DNS records (SPF/DKIM) until it shows *Verified*.
2. Create an API key (Sending access) → `RESEND_API_KEY`.
3. Set `EMAIL_FROM` to an address on that domain.
Without these, the app **does not send e-mail and says so**: registration still works, the confirmation screen tells the user to keep their reference, and the admin sees a warning banner plus an explicit "e-mail niet verzonden" message, with a button to resend the pledge e-mail later.

## 4. First admin account
1. Supabase Dashboard → Authentication → Users → **Add user** → email + password (tick *Auto confirm*).
2. Authorize that email with **either** `ADMIN_EMAILS=that@email` **or** SQL:
   `insert into public.admin_users (email) values ('that@email');`
   (The `admin_users` table is also what grants RLS read access.)
3. Log in at `/admin/login`.

## 5. Local development
```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
npm run typecheck && npm run lint && npm run test:smoke
```
A local Supabase stack is possible with Docker: `npx supabase start`, then use the printed URL and keys.

## 6. Deployment (Vercel)
1. Push to GitHub → import in Vercel.
2. Add all env vars (Production). Set `NEXT_PUBLIC_SITE_URL` to the final `https://` domain.
3. Deploy, then in Supabase → Authentication → URL configuration set the Site URL to the same domain.
4. Open `/admin/qr`. The page only reports a **production** QR code when `NEXT_PUBLIC_SITE_URL` is an https domain; otherwise it's labelled **PREVIEW — niet printen**. Download PNG/SVG for print.

## Security & privacy notes
- RLS on every table; anon can only read `campaign_stats` and `campaign_settings`. Admins get read-only RLS access; all writes go through server code that re-checks the allowlist (`requireAdmin` in every page and action).
- Photos: type checked by decoding (not by MIME), max 5 MB, re-encoded with sharp (strips EXIF/GPS/XMP), stored in private buckets, viewed only via 10-minute signed URLs.
- Rate limiting: in-memory (5 / 10 min) + Postgres-backed per hashed IP (10 / hour). Honeypot field, same-origin check, one active registration per e-mail.
- CSV export neutralizes spreadsheet formula injection. Admin actions are written to `audit_log`.
- GDPR: privacy policy (Dutch), separate optional photo-promotion consent, deletion request form, admin hard-delete (data + files), configurable retention period shown in the policy. **This is not a legal review.** Have the policy and consent wording checked before launch, and add the controller's contact details. Automatic deletion after the retention period isn't scheduled; run it manually or add a `pg_cron` job.
