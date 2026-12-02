import "server-only";
import { Resend } from "resend";
import { serverEnv } from "@/lib/env";

export type SendResult = { ok: true; id: string } | { ok: false; error: string; notConfigured?: boolean };

export function isEmailConfigured() {
  const { resendApiKey, emailFrom } = serverEnv();
  return Boolean(resendApiKey && emailFrom);
}

/** Sends an email through Resend. Never pretends success: returns ok:false when not configured or on error. */
export async function sendEmail(opts: {
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments?: { filename: string; content: Buffer }[];
  idempotencyKey?: string;
}): Promise<SendResult> {
  const { resendApiKey, emailFrom } = serverEnv();
  if (!resendApiKey || !emailFrom) {
    return { ok: false, notConfigured: true, error: "E-mail is niet geconfigureerd (RESEND_API_KEY / EMAIL_FROM ontbreken)." };
  }
  try {
    const resend = new Resend(resendApiKey);
    const { data, error } = await resend.emails.send(
      {
        from: emailFrom,
        to: [opts.to],
        subject: opts.subject,
        html: opts.html,
        text: opts.text,
        attachments: opts.attachments,
      },
      opts.idempotencyKey ? { idempotencyKey: opts.idempotencyKey } : undefined,
    );
    if (error || !data) return { ok: false, error: error?.message ?? "Onbekende fout bij verzenden." };
    return { ok: true, id: data.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Onbekende fout bij verzenden." };
  }
}
