"use client";

import { useState } from "react";
import { PricingCard } from "@/components/home/PricingCard";
import { Reveal } from "@/components/home/Reveal";
import { Switch } from "@/components/ui/switch";
import { FREE_PLAN, PRO_PLAN } from "@/lib/constants/homepage";
import {
  getProPlanPrice,
  getYearlySavingsPercent,
  type BillingPeriod,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";

const FREE_PRICE = { amount: "$0", period: "/forever" };
const YEARLY_LABEL_ID = "billing-yearly-label";

/** Billing toggle plus the Free and Pro cards; the Pro price follows the chosen period. */
export function PricingPlans() {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");

  return (
    <>
      <Reveal className="mb-10 flex items-center justify-center gap-3 text-sm">
        <PeriodLabel
          active={period === "monthly"}
          onSelect={() => setPeriod("monthly")}
        >
          Monthly
        </PeriodLabel>
        <Switch
          checked={period === "yearly"}
          onCheckedChange={(yearly) => setPeriod(yearly ? "yearly" : "monthly")}
          aria-labelledby={YEARLY_LABEL_ID}
        />
        <PeriodLabel
          id={YEARLY_LABEL_ID}
          active={period === "yearly"}
          onSelect={() => setPeriod("yearly")}
        >
          Yearly{" "}
          <span className="ml-1 rounded-full bg-link/15 px-2 py-0.5 text-xs font-medium text-link">
            Save {getYearlySavingsPercent()}%
          </span>
        </PeriodLabel>
      </Reveal>
      <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <Reveal>
          <PricingCard plan={FREE_PLAN} price={FREE_PRICE} />
        </Reveal>
        <Reveal>
          <PricingCard plan={PRO_PLAN} price={getProPlanPrice(period)} />
        </Reveal>
      </div>
    </>
  );
}

interface PeriodLabelProps {
  id?: string;
  active: boolean;
  onSelect: () => void;
  children: React.ReactNode;
}

/** Clickable label beside the switch (the switch itself stays the keyboard control). */
function PeriodLabel({ id, active, onSelect, children }: PeriodLabelProps) {
  return (
    <span
      id={id}
      onClick={onSelect}
      className={cn(
        "cursor-pointer transition-colors select-none",
        active ? "font-medium text-foreground" : "text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}
