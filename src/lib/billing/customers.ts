import { getBillingUser, saveStripeCustomerId } from "@/lib/db/billing";
import { getStripe } from "@/lib/stripe";

/** The user's Stripe customer id, creating the customer on first use. */
export async function getOrCreateStripeCustomer(userId: string): Promise<string> {
  const user = await getBillingUser(userId);
  if (!user) throw new Error("User not found");
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await getStripe().customers.create(
    { email: user.email, name: user.name ?? undefined, metadata: { userId } },
    // Two quick clicks create one customer, not two.
    { idempotencyKey: `devstash-customer-${userId}` },
  );

  const stored = await saveStripeCustomerId(userId, customer.id);
  if (!stored) throw new Error("Saving the Stripe customer failed");
  return stored;
}
