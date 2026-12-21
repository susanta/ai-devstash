import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { HANDLED_EVENTS, handleStripeEvent } from "@/lib/billing/webhooks";
import { getStripe, getStripeWebhookSecret } from "@/lib/stripe";

/**
 * Stripe webhook. No auth (the proxy matcher skips /api): trust comes from the signature.
 * 400 for a missing or invalid signature, 500 when handling fails (so Stripe retries),
 * 200 otherwise, including event types we don't handle.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  // Signature verification needs the raw body exactly as sent, so never parse it first.
  const body = await request.text();

  // Missing config is our fault, not the sender's: let it throw (500) so Stripe retries later.
  const secret = getStripeWebhookSecret();

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(body, signature, secret);
  } catch (error) {
    console.error("Stripe webhook signature verification failed", error);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!HANDLED_EVENTS.has(event.type)) return NextResponse.json({ received: true });

  try {
    await handleStripeEvent(event);
  } catch (error) {
    console.error(`Stripe webhook ${event.type} (${event.id}) failed`, error);
    return NextResponse.json({ error: "Webhook handling failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
