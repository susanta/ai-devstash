"use server";

import { redirect } from "next/navigation";

import { NOT_SIGNED_IN_ERROR } from "@/lib/actions/results";
import { getAppUrl } from "@/lib/app-url";
import { getSessionUserId } from "@/lib/auth/session";
import { getOrCreateStripeCustomer } from "@/lib/billing/customers";
import { getPriceId, isBillingPeriod } from "@/lib/billing/plans";
import { getBillingUser } from "@/lib/db/billing";
import { checkRateLimit, getRateLimitMessage } from "@/lib/rate-limit";
import { getStripe } from "@/lib/stripe";
import type { ActionFailure } from "@/types/action-result";

const INVALID_PERIOD_ERROR = "Choose monthly or yearly billing.";
const ALREADY_PRO_ERROR = "You're already on Pro. Use Manage billing to change your plan.";
const CHECKOUT_ERROR = "Could not start checkout. Please try again.";
const NO_BILLING_ACCOUNT_ERROR = "There's no billing account yet. Upgrade to Pro first.";
const PORTAL_ERROR = "Could not open billing. Please try again.";

/** Billing actions redirect to Stripe on success, so they only ever return a failure. */
export type BillingActionResult = ActionFailure;

/**
 * Starts Stripe Checkout for DevStash Pro and redirects there. Pro is granted later by the
 * verified webhook, never by the success redirect.
 */
export async function startCheckout(period: unknown): Promise<BillingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };
  if (!isBillingPeriod(period)) return { success: false, error: INVALID_PERIOD_ERROR };

  const limit = await checkRateLimit("checkout", userId);
  if (!limit.success) return { success: false, error: getRateLimitMessage(limit.reset) };

  let url: string | null;
  try {
    const user = await getBillingUser(userId);
    if (!user) return { success: false, error: NOT_SIGNED_IN_ERROR };
    if (user.isPro && user.stripeSubscriptionId) return { success: false, error: ALREADY_PRO_ERROR };

    const customer = await getOrCreateStripeCustomer(userId);
    const appUrl = getAppUrl();
    const session = await getStripe().checkout.sessions.create({
      mode: "subscription",
      customer,
      client_reference_id: userId,
      line_items: [{ price: getPriceId(period), quantity: 1 }],
      subscription_data: { metadata: { userId } },
      allow_promotion_codes: true,
      success_url: `${appUrl}/settings?checkout=success#billing`,
      cancel_url: `${appUrl}/settings?checkout=canceled#billing`,
    });
    url = session.url;
  } catch (error) {
    console.error("Start checkout failed", error);
    return { success: false, error: CHECKOUT_ERROR };
  }

  if (!url) return { success: false, error: CHECKOUT_ERROR };
  // Outside try/catch: redirect() works by throwing.
  redirect(url);
}

/** Opens the Stripe Billing Portal (plan changes, payment method, invoices, cancellation). */
export async function openBillingPortal(): Promise<BillingActionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  let url: string;
  try {
    const user = await getBillingUser(userId);
    if (!user?.stripeCustomerId) return { success: false, error: NO_BILLING_ACCOUNT_ERROR };

    const portal = await getStripe().billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${getAppUrl()}/settings#billing`,
    });
    url = portal.url;
  } catch (error) {
    console.error("Open billing portal failed", error);
    return { success: false, error: PORTAL_ERROR };
  }

  redirect(url);
}
