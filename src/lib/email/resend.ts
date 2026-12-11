import { Resend } from "resend";

// Resend's test sender only delivers to the account owner's address until a domain is verified.
const DEFAULT_EMAIL_FROM = "DevStash <onboarding@resend.dev>";

let client: Resend | undefined;

function getResend(): Resend {
  if (client) return client;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set");

  client = new Resend(apiKey);
  return client;
}

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  idempotencyKey?: string;
}

/** Sends an email. Returns `false` (and logs) on failure instead of throwing. */
export async function sendEmail({ idempotencyKey, ...message }: EmailMessage): Promise<boolean> {
  try {
    const { error } = await getResend().emails.send(
      { from: process.env.EMAIL_FROM ?? DEFAULT_EMAIL_FROM, ...message },
      idempotencyKey ? { idempotencyKey } : undefined,
    );
    if (error) {
      console.error("Resend rejected email", error.name, error.message);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Failed to send email", error);
    return false;
  }
}
