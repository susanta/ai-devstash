import { describe, expect, it } from "vitest";
import { formatPrice, getProPlanPrice, getYearlySavingsPercent } from "@/lib/pricing";

describe("formatPrice", () => {
  it("drops decimals for whole amounts", () => {
    expect(formatPrice(8)).toBe("$8");
    expect(formatPrice(0)).toBe("$0");
  });

  it("keeps two decimals otherwise", () => {
    expect(formatPrice(6.5)).toBe("$6.50");
  });
});

describe("getYearlySavingsPercent", () => {
  it("is 25% for $72/year against $8/month", () => {
    expect(getYearlySavingsPercent()).toBe(25);
  });

  it("never goes below zero", () => {
    expect(getYearlySavingsPercent(5, 100)).toBe(0);
  });

  it("is zero when there is no monthly price", () => {
    expect(getYearlySavingsPercent(0, 0)).toBe(0);
  });
});

describe("getProPlanPrice", () => {
  it("shows the monthly price", () => {
    expect(getProPlanPrice("monthly")).toEqual({ amount: "$8", period: "/month", note: "Billed monthly" });
  });

  it("shows the yearly price with its per-month figure", () => {
    expect(getProPlanPrice("yearly")).toEqual({
      amount: "$72",
      period: "/year",
      note: "$6/month, billed yearly",
    });
  });
});
