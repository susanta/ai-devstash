import { afterEach, describe, expect, it, vi } from "vitest";

import { getPriceId, isBillingPeriod, isProSubscriptionStatus } from "@/lib/billing/plans";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isBillingPeriod", () => {
  it.each(["monthly", "yearly"])("accepts %j", (value) => {
    expect(isBillingPeriod(value)).toBe(true);
  });

  it.each(["weekly", "", "Monthly", null, undefined, 1, {}])("rejects %j", (value) => {
    expect(isBillingPeriod(value)).toBe(false);
  });
});

describe("getPriceId", () => {
  it("returns the monthly and yearly price ids, trimmed", () => {
    vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", " price_monthly ");
    vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "price_yearly");

    expect(getPriceId("monthly")).toBe("price_monthly");
    expect(getPriceId("yearly")).toBe("price_yearly");
  });

  it("throws naming the variable when it's unset", () => {
    vi.stubEnv("STRIPE_PRICE_ID_MONTHLY", undefined);

    expect(() => getPriceId("monthly")).toThrow("STRIPE_PRICE_ID_MONTHLY");
  });

  it("throws naming the variable when it's blank", () => {
    vi.stubEnv("STRIPE_PRICE_ID_YEARLY", "   ");

    expect(() => getPriceId("yearly")).toThrow("STRIPE_PRICE_ID_YEARLY");
  });
});

describe("isProSubscriptionStatus", () => {
  it.each(["active", "trialing", "past_due"])("grants Pro for %s", (status) => {
    expect(isProSubscriptionStatus(status)).toBe(true);
  });

  it.each(["canceled", "unpaid", "incomplete", "incomplete_expired", "paused", ""])(
    "doesn't grant Pro for %j",
    (status) => {
      expect(isProSubscriptionStatus(status)).toBe(false);
    },
  );
});
