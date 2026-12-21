import { BILLING_PERIODS, type BillingPeriod } from "@/lib/pricing";

const PRICE_ID_ENV: Record<BillingPeriod, string> = {
  monthly: "STRIPE_PRICE_ID_MONTHLY",
  yearly: "STRIPE_PRICE_ID_YEARLY",
};

export function isBillingPeriod(value: unknown): value is BillingPeriod {
  return typeof value === "string" && (BILLING_PERIODS as readonly string[]).includes(value);
}

/** The Stripe price id for a billing period; throws naming the variable when it isn't set. */
export function getPriceId(period: BillingPeriod): string {
  const name = PRICE_ID_ENV[period];
  const id = process.env[name]?.trim();
  if (!id) throw new Error(`Stripe is not configured (${name})`);
  return id;
}

/**
 * Subscription statuses that grant Pro. `past_due` counts as a grace period while Stripe
 * retries the payment; access ends when the subscription is canceled after the last retry.
 */
const PRO_SUBSCRIPTION_STATUSES: ReadonlySet<string> = new Set(["active", "trialing", "past_due"]);

export function isProSubscriptionStatus(status: string): boolean {
  return PRO_SUBSCRIPTION_STATUSES.has(status);
}
