import type Stripe from "stripe";

import { isProSubscriptionStatus } from "@/lib/billing/plans";
import { findUserIdByCustomerId, updateUserSubscription } from "@/lib/db/billing";
import { getStripe } from "@/lib/stripe";

/** Events the webhook acts on; anything else is acknowledged and ignored. */
export const HANDLED_EVENTS: ReadonlySet<string> = new Set<Stripe.Event.Type>([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "customer.subscription.paused",
  "customer.subscription.resumed",
  "invoice.paid",
  "invoice.payment_failed",
]);

function idOf(value: string | { id: string } | null | undefined): string | null {
  if (!value) return null;
  return typeof value === "string" ? value : value.id;
}

/**
 * Reads the subscription's latest state from Stripe and writes it to its user. Re-fetching
 * (instead of trusting the event payload) makes repeated and out-of-order events safe.
 * The user is found by Stripe customer id, then the Checkout `client_reference_id`, then
 * the subscription's `metadata.userId`. An unknown user is logged and skipped, since
 * retrying the event wouldn't find one either.
 */
export async function syncSubscription(subscriptionId: string, fallbackUserId?: string | null): Promise<void> {
  const subscription = await getStripe().subscriptions.retrieve(subscriptionId);
  const customerId = idOf(subscription.customer);
  if (!customerId) throw new Error(`Subscription ${subscriptionId} has no customer`);

  const userId =
    (await findUserIdByCustomerId(customerId)) ?? fallbackUserId ?? subscription.metadata?.userId ?? null;
  if (!userId) {
    console.error("Stripe webhook: no user for customer", customerId);
    return;
  }

  const updated = await updateUserSubscription(userId, {
    isPro: isProSubscriptionStatus(subscription.status),
    stripeCustomerId: customerId,
    stripeSubscriptionId: subscription.status === "canceled" ? null : subscription.id,
  });
  if (!updated) console.error("Stripe webhook: user no longer exists", userId);
}

/** The subscription an invoice belongs to (under `parent` in current API versions). */
function subscriptionIdFromInvoice(invoice: Stripe.Invoice): string | null {
  return idOf(invoice.parent?.subscription_details?.subscription);
}

export async function handleStripeEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode !== "subscription") return;
      const subscriptionId = idOf(session.subscription);
      if (subscriptionId) await syncSubscription(subscriptionId, session.client_reference_id);
      return;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed":
      await syncSubscription(event.data.object.id);
      return;
    case "invoice.paid":
    case "invoice.payment_failed": {
      // payment_failed: Stripe's own emails tell the customer (Dashboard billing settings).
      const subscriptionId = subscriptionIdFromInvoice(event.data.object);
      if (subscriptionId) await syncSubscription(subscriptionId);
      return;
    }
    default:
      return;
  }
}
