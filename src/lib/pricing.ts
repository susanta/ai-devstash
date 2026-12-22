export const PRO_PRICE_MONTHLY = 8;
export const PRO_PRICE_YEARLY = 72;

export const FREE_ITEM_LIMIT = 50;
export const FREE_COLLECTION_LIMIT = 3;

export const BILLING_PERIODS = ["monthly", "yearly"] as const;
export type BillingPeriod = (typeof BILLING_PERIODS)[number];

export interface PlanPrice {
  amount: string;
  period: string;
  note: string;
}

/** The Free plan's price as shown on the plan cards. */
export const FREE_PLAN_PRICE: Pick<PlanPrice, "amount" | "period"> = { amount: "$0", period: "/forever" };

/** "$8", or "$6.50" when the amount isn't a whole number. */
export function formatPrice(amount: number): string {
  return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
}

/** Whole-percent saving of paying yearly instead of 12 monthly payments (25 for $72 vs $8). */
export function getYearlySavingsPercent(
  monthly = PRO_PRICE_MONTHLY,
  yearly = PRO_PRICE_YEARLY,
): number {
  const fullYear = monthly * 12;
  if (fullYear <= 0) return 0;
  return Math.max(0, Math.round((1 - yearly / fullYear) * 100));
}

/** The Pro price shown for a billing period, with the per-month figure for yearly billing. */
export function getProPlanPrice(period: BillingPeriod): PlanPrice {
  if (period === "yearly") {
    return {
      amount: formatPrice(PRO_PRICE_YEARLY),
      period: "/year",
      note: `${formatPrice(PRO_PRICE_YEARLY / 12)}/month, billed yearly`,
    };
  }
  return {
    amount: formatPrice(PRO_PRICE_MONTHLY),
    period: "/month",
    note: "Billed monthly",
  };
}
