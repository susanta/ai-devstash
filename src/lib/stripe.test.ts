import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Fresh module per test, since the client is cached at module level.
async function loadStripeModule() {
  return import("@/lib/stripe");
}

beforeEach(() => {
  vi.resetModules();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getStripe", () => {
  it("throws a clear error when the secret key is unset", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", undefined);
    const { getStripe } = await loadStripeModule();

    expect(() => getStripe()).toThrow("Stripe is not configured (STRIPE_SECRET_KEY)");
  });

  it("throws when the secret key is blank", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "  ");
    const { getStripe } = await loadStripeModule();

    expect(() => getStripe()).toThrow("STRIPE_SECRET_KEY");
  });

  it("creates the client once and reuses it", async () => {
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_dummy");
    const { getStripe } = await loadStripeModule();

    const client = getStripe();
    expect(client).toBe(getStripe());
  });
});

describe("getStripeWebhookSecret", () => {
  it("returns the trimmed secret", async () => {
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", " whsec_test ");
    const { getStripeWebhookSecret } = await loadStripeModule();

    expect(getStripeWebhookSecret()).toBe("whsec_test");
  });

  it("throws a clear error when unset", async () => {
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", undefined);
    const { getStripeWebhookSecret } = await loadStripeModule();

    expect(() => getStripeWebhookSecret()).toThrow("Stripe is not configured (STRIPE_WEBHOOK_SECRET)");
  });
});
