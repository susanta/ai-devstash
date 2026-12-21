import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSessionUserId: vi.fn(),
  checkRateLimit: vi.fn(),
  getBillingUser: vi.fn(),
  getOrCreateStripeCustomer: vi.fn(),
  checkoutCreate: vi.fn(),
  portalCreate: vi.fn(),
  redirect: vi.fn(),
}));

/** next/navigation's redirect() throws; the sentinel lets tests see where it pointed. */
class RedirectSentinel extends Error {
  constructor(readonly url: string) {
    super(`redirect:${url}`);
  }
}

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/auth/session", () => ({ getSessionUserId: mocks.getSessionUserId }));
vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: mocks.checkRateLimit,
  getRateLimitMessage: () => "Too many attempts. Please try again in 5 minutes.",
}));
vi.mock("@/lib/db/billing", () => ({ getBillingUser: mocks.getBillingUser }));
vi.mock("@/lib/billing/customers", () => ({ getOrCreateStripeCustomer: mocks.getOrCreateStripeCustomer }));
vi.mock("@/lib/stripe", () => ({
  getStripe: () => ({
    checkout: { sessions: { create: mocks.checkoutCreate } },
    billingPortal: { sessions: { create: mocks.portalCreate } },
  }),
}));

import { openBillingPortal, startCheckout } from "@/actions/billing";

const FREE_USER = {
  id: "user-1",
  email: "ada@example.com",
  name: "Ada",
  isPro: false,
  stripeCustomerId: null,
  stripeSubscriptionId: null,
};

beforeEach(() => {
  vi.stubEnv("APP_URL", "https://devstash.test");
  vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", "price_monthly");
  vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "price_yearly");
  mocks.getSessionUserId.mockResolvedValue("user-1");
  mocks.checkRateLimit.mockResolvedValue({ success: true, remaining: 9, reset: 0 });
  mocks.getBillingUser.mockResolvedValue(FREE_USER);
  mocks.getOrCreateStripeCustomer.mockResolvedValue("cus_1");
  mocks.checkoutCreate.mockResolvedValue({ url: "https://checkout.stripe.com/c/pay/cs_test_1" });
  mocks.portalCreate.mockResolvedValue({ url: "https://billing.stripe.com/p/session/test_1" });
  mocks.redirect.mockImplementation((url: string) => {
    throw new RedirectSentinel(url);
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("startCheckout", () => {
  it("refuses when signed out", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);

    await expect(startCheckout("monthly")).resolves.toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it.each(["weekly", "", null, 12])("refuses the billing period %j", async (period) => {
    await expect(startCheckout(period)).resolves.toEqual({
      success: false,
      error: "Choose monthly or yearly billing.",
    });
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });

  it("refuses when rate limited, keyed by user id", async () => {
    mocks.checkRateLimit.mockResolvedValue({ success: false, remaining: 0, reset: Date.now() + 300_000 });

    await expect(startCheckout("monthly")).resolves.toEqual({
      success: false,
      error: "Too many attempts. Please try again in 5 minutes.",
    });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith("checkout", "user-1");
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });

  it("refuses a user who already has Pro with a subscription", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, isPro: true, stripeSubscriptionId: "sub_1" });

    await expect(startCheckout("yearly")).resolves.toEqual({
      success: false,
      error: "You're already on Pro. Use Manage billing to change your plan.",
    });
    expect(mocks.getOrCreateStripeCustomer).not.toHaveBeenCalled();
  });

  it.each([
    ["monthly", "price_monthly"],
    ["yearly", "price_yearly"],
  ])("creates a %s subscription Checkout and redirects to it", async (period, priceId) => {
    await expect(startCheckout(period)).rejects.toThrow(RedirectSentinel);

    expect(mocks.getOrCreateStripeCustomer).toHaveBeenCalledWith("user-1");
    expect(mocks.checkoutCreate).toHaveBeenCalledWith({
      mode: "subscription",
      customer: "cus_1",
      client_reference_id: "user-1",
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: { metadata: { userId: "user-1" } },
      allow_promotion_codes: true,
      success_url: "https://devstash.test/settings?checkout=success#billing",
      cancel_url: "https://devstash.test/settings?checkout=canceled#billing",
    });
    expect(mocks.redirect).toHaveBeenCalledWith("https://checkout.stripe.com/c/pay/cs_test_1");
  });

  it("returns an error when Stripe gives no Checkout URL", async () => {
    mocks.checkoutCreate.mockResolvedValue({ url: null });

    await expect(startCheckout("monthly")).resolves.toEqual({
      success: false,
      error: "Could not start checkout. Please try again.",
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("returns a generic error when Stripe fails", async () => {
    mocks.checkoutCreate.mockRejectedValue(new Error("Stripe is down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(startCheckout("monthly")).resolves.toEqual({
      success: false,
      error: "Could not start checkout. Please try again.",
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("returns a generic error when a price id isn't configured", async () => {
    vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "");
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(startCheckout("yearly")).resolves.toEqual({
      success: false,
      error: "Could not start checkout. Please try again.",
    });
    expect(mocks.checkoutCreate).not.toHaveBeenCalled();
  });
});

describe("openBillingPortal", () => {
  it("refuses when signed out", async () => {
    mocks.getSessionUserId.mockResolvedValue(null);

    await expect(openBillingPortal()).resolves.toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.portalCreate).not.toHaveBeenCalled();
  });

  it("refuses a user without a Stripe customer", async () => {
    await expect(openBillingPortal()).resolves.toEqual({
      success: false,
      error: "There's no billing account yet. Upgrade to Pro first.",
    });
    expect(mocks.portalCreate).not.toHaveBeenCalled();
  });

  it("opens the portal for the user's customer and redirects to it", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" });

    await expect(openBillingPortal()).rejects.toThrow(RedirectSentinel);

    expect(mocks.portalCreate).toHaveBeenCalledWith({
      customer: "cus_1",
      return_url: "https://devstash.test/settings#billing",
    });
    expect(mocks.redirect).toHaveBeenCalledWith("https://billing.stripe.com/p/session/test_1");
  });

  it("returns a generic error when Stripe fails", async () => {
    mocks.getBillingUser.mockResolvedValue({ ...FREE_USER, stripeCustomerId: "cus_1" });
    mocks.portalCreate.mockRejectedValue(new Error("Stripe is down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(openBillingPortal()).resolves.toEqual({
      success: false,
      error: "Could not open billing. Please try again.",
    });
    expect(mocks.redirect).not.toHaveBeenCalled();
  });
});
