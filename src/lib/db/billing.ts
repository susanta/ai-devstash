import { prisma } from "@/lib/prisma";

export interface BillingUser {
  id: string;
  email: string;
  name: string | null;
  isPro: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
}

export interface SubscriptionUpdate {
  isPro: boolean;
  stripeCustomerId: string;
  stripeSubscriptionId: string | null;
}

export async function getBillingUser(userId: string): Promise<BillingUser | null> {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      isPro: true,
      stripeCustomerId: true,
      stripeSubscriptionId: true,
    },
  });
}

/**
 * Saves the Stripe customer id only if the user has none yet, so a concurrent request can't
 * overwrite it. Returns the id actually stored (null when the user no longer exists).
 */
export async function saveStripeCustomerId(userId: string, customerId: string): Promise<string | null> {
  await prisma.user.updateMany({
    where: { id: userId, stripeCustomerId: null },
    data: { stripeCustomerId: customerId },
  });
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { stripeCustomerId: true },
  });
  return user?.stripeCustomerId ?? null;
}

export async function findUserIdByCustomerId(customerId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({
    where: { stripeCustomerId: customerId },
    select: { id: true },
  });
  return user?.id ?? null;
}

/** Writes a subscription's current state to the user; false when no user matched. */
export async function updateUserSubscription(userId: string, data: SubscriptionUpdate): Promise<boolean> {
  const { count } = await prisma.user.updateMany({ where: { id: userId }, data });
  return count > 0;
}
