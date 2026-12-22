"use client";

import { useState } from "react";
import { BillingPeriodToggle } from "@/components/billing/BillingPeriodToggle";
import { PricingCard } from "@/components/home/PricingCard";
import { Reveal } from "@/components/home/Reveal";
import { FREE_PLAN, PRO_PLAN } from "@/lib/constants/homepage";
import { FREE_PLAN_PRICE, getProPlanPrice, type BillingPeriod } from "@/lib/pricing";

/** Billing toggle plus the Free and Pro cards; the Pro price follows the chosen period. */
export function PricingPlans() {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");

  return (
    <>
      <Reveal className="mb-10">
        <BillingPeriodToggle period={period} onChange={setPeriod} />
      </Reveal>
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <Reveal>
          <PricingCard plan={FREE_PLAN} price={FREE_PLAN_PRICE} />
        </Reveal>
        <Reveal>
          <PricingCard plan={PRO_PLAN} price={getProPlanPrice(period)} />
        </Reveal>
      </div>
    </>
  );
}
