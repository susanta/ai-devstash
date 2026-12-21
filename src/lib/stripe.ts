import Stripe from "stripe";

let client: Stripe | null = null;

/**
 * Server-only Stripe client, created on first use. Uses the API version pinned by the installed
 * `stripe` package, so request and response types always match the SDK.
 */
export function getStripe(): Stripe {
  if (client) return client;

  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) throw new Error("Stripe is not configured (STRIPE_SECRET_KEY)");

  client = new Stripe(key, { maxNetworkRetries: 2, appInfo: { name: "DevStash" } });
  return client;
}

/** Secret used to verify Stripe webhook signatures. */
export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) throw new Error("Stripe is not configured (STRIPE_WEBHOOK_SECRET)");
  return secret;
}
