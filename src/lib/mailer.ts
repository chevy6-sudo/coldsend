import { Resend } from "resend";
import { env } from "@/lib/env";

export interface SendArgs {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  headers?: Record<string, string>;
}

export interface SendResult {
  ok: boolean;
  id?: string;
  error?: string;
}

/**
 * Send a single email via Resend using the account's own API key (falls back to
 * the platform key if the account hasn't configured one).
 */
export async function sendEmail(args: SendArgs): Promise<SendResult> {
  const apiKey = args.apiKey || env.resendApiKey;
  if (!apiKey) {
    return { ok: false, error: "No Resend API key configured" };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: args.from,
      to: args.to,
      subject: args.subject,
      html: args.html,
      replyTo: args.replyTo,
      headers: args.headers,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, id: data?.id };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Unknown send error" };
  }
}
