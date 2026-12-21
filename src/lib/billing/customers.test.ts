import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getBillingUser: vi.fn(),
  saveStripeCustomerId: vi.fn(),
  customersCreate: vi.fn(),
}));

vi.mock("@/lib/db/billing", () => ({
  getBillingUser: mocks.getBillingUser,
  saveStripeCustomerId: mocks.saveStripeCustomerId,
}));
vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({ customers: { create: mocks.customersCreate } }),
}));

import { getOrCreateStripeCustomer } from "@/lib/billing/customers";

const USER = {
  id: "user-1",
  email: "ada@example.com",
  name: "Ada",
  isPro: false,
  stripeCustomerId: null,
  stripeSubscriptionId: null,
};

describe("getOrCreateStripeCustomer", () => {
  it("returns the stored customer id without calling Stripe", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...USER, stripeCustomerId: "cus_existing" });

    await expect(getOrCreateStripeCustomer("user-1")).resolves.toBe("cus_existing");
    expect(mocks.customersCreate).not.toHaveBeenCalled();
    expect(mocks.saveStripeCustomerId).not.toHaveBeenCalled();
  });

  it("creates a customer with the user's details and an idempotency key, then saves it", async () => {
    mocks.getBillingUser.mockResolvedValue(USER);
    mocks.customersCreate.mockResolvedValue({ id: "cus_new" });
    mocks.saveStripeCustomerId.mockResolvedValue("cus_new");

    await expect(getOrCreateStripeCustomer("user-1")).resolves.toBe("cus_new");
    expect(mocks.customersCreate).toHaveBeenCalledWith(
      { email: "ada@example.com", name: "Ada", metadata: { userId: "user-1" } },
      { idempotencyKey: "devstash-customer-user-1" },
    );
    expect(mocks.saveStripeCustomerId).toHaveBeenCalledWith("user-1", "cus_new");
  });

  it("leaves the name out when the user has none", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...USER, name: null });
    mocks.customersCreate.mockResolvedValue({ id: "cus_new" });
    mocks.saveStripeCustomerId.mockResolvedValue("cus_new");

    await getOrCreateStripeCustomer("user-1");
    expect(mocks.customersCreate.mock.calls[0][0]).toEqual({
      email: "ada@example.com",
      name: undefined,
      metadata: { userId: "user-1" },
    });
  });

  it("returns the id another request already stored", async () => {
    mocks.getBillingUser.mockResolvedValue(USER);
    mocks.customersCreate.mockResolvedValue({ id: "cus_new" });
    mocks.saveStripeCustomerId.mockResolvedValue("cus_first");

    await expect(getOrCreateStripeCustomer("user-1")).resolves.toBe("cus_first");
  });

  it("throws when the user doesn't exist", async () => {
    mocks.getBillingUser.mockResolvedValue(null);

    await expect(getOrCreateStripeCustomer("user-1")).rejects.toThrow("User not found");
    expect(mocks.customersCreate).not.toHaveBeenCalled();
  });

  it("throws when the customer id couldn't be saved", async () => {
    mocks.getBillingUser.mockResolvedValue(USER);
    mocks.customersCreate.mockResolvedValue({ id: "cus_new" });
    mocks.saveStripeCustomerId.mockResolvedValue(null);

    await expect(getOrCreateStripeCustomer("user-1")).rejects.toThrow("Saving the Stripe customer failed");
  });

  it("lets a Stripe error propagate", async () => {
    mocks.getBillingUser.mockResolvedValue(USER);
    mocks.customersCreate.mockRejectedValue(new Error("Stripe is down"));

    await expect(getOrCreateStripeCustomer("user-1")).rejects.toThrow("Stripe is down");
    expect(mocks.saveStripeCustomerId).not.toHaveBeenCalled();
  });
});
