import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  retrieve: vi.fn(),
  findUserIdByCustomerId: vi.fn(),
  updateUserSubscription: vi.fn(),
}));

vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ subscriptions: { retrieve: mocks.retrieve } }),
}));
vi.mock("@/lib/db/billing", () => ({
  findUserIdByCustomerId: mocks.findUserIdByCustomerId,
  updateUserSubscription: mocks.updateUserSubscription,
}));

import { HANDLED_EVENTS, handleStripeEvent, syncSubscription } from "@/lib/billing/webhooks";

function subscription(overrides: Record<string, unknown> = {}) {
  return { id: "sub_1", customer: "cus_1", status: "active", metadata: {}, ...overrides };
}

/** Builds just enough of a Stripe event for the handler. */
function event(type: string, object: Record<string, unknown>): Stripe.Event {
  return { id: "evt_1", type, data: { object } } as unknown as Stripe.Event;
}

beforeEach(() => {
  mocks.retrieve.mockResolvedValue(subscription());
  mocks.findUserIdByCustomerId.mockResolvedValue("user-1");
  mocks.updateUserSubscription.mockResolvedValue(true);
});

describe("HANDLED_EVENTS", () => {
  it("covers checkout, subscription lifecycle and invoice payment events", () => {
    expect([...HANDLED_EVENTS].sort()).toEqual(
      [
        "checkout.session.completed",
        "customer.subscription.created",
        "customer.subscription.deleted",
        "customer.subscription.paused",
        "customer.subscription.resumed",
        "customer.subscription.updated",
        "invoice.paid",
        "invoice.payment_failed",
      ].sort(),
    );
  });
});

describe("syncSubscription", () => {
  it("re-fetches the subscription from Stripe and writes its state", async () => {
    await syncSubscription("sub_1");

    expect(mocks.retrieve).toHaveBeenCalledWith("sub_1");
    expect(mocks.findUserIdByCustomerId).toHaveBeenCalledWith("cus_1");
    expect(mocks.updateUserSubscription).toHaveBeenCalledWith("user-1", {
      isPro: true,
      stripeCustomerId: "cus_1",
      stripeSubscriptionId: "sub_1",
    });
  });

  it.each(["active", "trialing", "past_due"])("grants Pro for %s", async (status) => {
    mocks.retrieve.mockResolvedValue(subscription({ status }));

    await syncSubscription("sub_1");

    expect(mocks.updateUserSubscription.mock.calls[0][1]).toMatchObject({ isPro: true, stripeSubscriptionId: "sub_1" });
  });

  it("revokes Pro and clears the subscription id when canceled", async () => {
    mocks.retrieve.mockResolvedValue(subscription({ status: "canceled" }));

    await syncSubscription("sub_1");

    expect(mocks.updateUserSubscription).toHaveBeenCalledWith("user-1", {
      isPro: false,
      stripeCustomerId: "cus_1",
      stripeSubscriptionId: null,
    });
  });

  it.each(["unpaid", "paused", "incomplete", "incomplete_expired"])(
    "revokes Pro but keeps the subscription id for %s",
    async (status) => {
      mocks.retrieve.mockResolvedValue(subscription({ status }));

      await syncSubscription("sub_1");

      expect(mocks.updateUserSubscription.mock.calls[0][1]).toEqual({
        isPro: false,
        stripeCustomerId: "cus_1",
        stripeSubscriptionId: "sub_1",
      });
    },
  );

  it("accepts an expanded customer object", async () => {
    mocks.retrieve.mockResolvedValue(subscription({ customer: { id: "cus_2" } }));

    await syncSubscription("sub_1");

    expect(mocks.findUserIdByCustomerId).toHaveBeenCalledWith("cus_2");
  });

  it("falls back to the given user id when no user has the customer id yet", async () => {
    mocks.findUserIdByCustomerId.mockResolvedValue(null);

    await syncSubscription("sub_1", "user-from-checkout");

    expect(mocks.updateUserSubscription.mock.calls[0][0]).toBe("user-from-checkout");
  });

  it("falls back to the subscription's metadata user id", async () => {
    mocks.findUserIdByCustomerId.mockResolvedValue(null);
    mocks.retrieve.mockResolvedValue(subscription({ metadata: { userId: "user-from-metadata" } }));

    await syncSubscription("sub_1");

    expect(mocks.updateUserSubscription.mock.calls[0][0]).toBe("user-from-metadata");
  });

  it("prefers the customer id match over the fallbacks", async () => {
    mocks.retrieve.mockResolvedValue(subscription({ metadata: { userId: "user-from-metadata" } }));

    await syncSubscription("sub_1", "user-from-checkout");

    expect(mocks.updateUserSubscription.mock.calls[0][0]).toBe("user-1");
  });

  it("logs and skips an unknown customer without throwing", async () => {
    mocks.findUserIdByCustomerId.mockResolvedValue(null);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(syncSubscription("sub_1")).resolves.toBeUndefined();
    expect(mocks.updateUserSubscription).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalled();
  });

  it("throws when the subscription has no customer", async () => {
    mocks.retrieve.mockResolvedValue(subscription({ customer: null }));

    await expect(syncSubscription("sub_1")).rejects.toThrow("has no customer");
  });

  it("lets a Stripe error propagate so the webhook returns 500 and Stripe retries", async () => {
    mocks.retrieve.mockRejectedValue(new Error("Stripe is down"));

    await expect(syncSubscription("sub_1")).rejects.toThrow("Stripe is down");
    expect(mocks.updateUserSubscription).not.toHaveBeenCalled();
  });

  it("lets a database error propagate", async () => {
    mocks.updateUserSubscription.mockRejectedValue(new Error("db down"));

    await expect(syncSubscription("sub_1")).rejects.toThrow("db down");
  });
});

describe("handleStripeEvent", () => {
  it("syncs a completed subscription Checkout with its client reference id", async () => {
    mocks.findUserIdByCustomerId.mockResolvedValue(null);

    await handleStripeEvent(
      event("checkout.session.completed", {
        mode: "subscription",
        subscription: "sub_1",
        client_reference_id: "user-9",
      }),
    );

    expect(mocks.retrieve).toHaveBeenCalledWith("sub_1");
    expect(mocks.updateUserSubscription.mock.calls[0][0]).toBe("user-9");
  });

  it("ignores a payment-mode Checkout", async () => {
    await handleStripeEvent(event("checkout.session.completed", { mode: "payment", subscription: null }));

    expect(mocks.retrieve).not.toHaveBeenCalled();
    expect(mocks.updateUserSubscription).not.toHaveBeenCalled();
  });

  it.each([
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "customer.subscription.paused",
    "customer.subscription.resumed",
  ])("syncs the subscription for %s", async (type) => {
    await handleStripeEvent(event(type, { id: "sub_7", status: "active" }));

    expect(mocks.retrieve).toHaveBeenCalledWith("sub_7");
    expect(mocks.updateUserSubscription).toHaveBeenCalled();
  });

  it.each(["invoice.paid", "invoice.payment_failed"])(
    "syncs the invoice's subscription from parent.subscription_details for %s",
    async (type) => {
      await handleStripeEvent(
        event(type, { parent: { subscription_details: { subscription: "sub_3" } } }),
      );

      expect(mocks.retrieve).toHaveBeenCalledWith("sub_3");
    },
  );

  it("ignores an invoice that isn't for a subscription", async () => {
    await handleStripeEvent(event("invoice.paid", { parent: null }));

    expect(mocks.retrieve).not.toHaveBeenCalled();
  });

  it("ignores event types it doesn't handle", async () => {
    await handleStripeEvent(event("customer.created", { id: "cus_1" }));

    expect(mocks.retrieve).not.toHaveBeenCalled();
    expect(mocks.updateUserSubscription).not.toHaveBeenCalled();
  });

  it("lets a sync failure propagate", async () => {
    mocks.retrieve.mockRejectedValue(new Error("Stripe is down"));

    await expect(
      handleStripeEvent(event("customer.subscription.updated", { id: "sub_1" })),
    ).rejects.toThrow("Stripe is down");
  });
});
