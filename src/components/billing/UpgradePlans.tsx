"use client";

import { Sparkles } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { startCheckout } from "@/actions/billing";
import { BillingPeriodToggle } from "@/components/billing/BillingPeriodToggle";
import { PricingCard } from "@/components/home/PricingCard";
import { GRADIENT_BUTTON } from "@/components/home/styles";
import { Button } from "@/components/ui/button";
import { FREE_PLAN, PRO_PLAN } from "@/lib/constants/homepage";
import { FREE_PLAN_PRICE, getProPlanPrice, type BillingPeriod } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const ACTION_CLASSES = "h-11 w-full";

/**
 * Free (current plan) and Pro cards with the billing period toggle. Upgrade starts Stripe
 * Checkout for the chosen period; on success the action redirects, so only failures return.
 */
export function UpgradePlans() {
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const [isPending, startTransition] = useTransition();

  function upgrade() {
    startTransition(async () => {
      const result = await startCheckout(period);
      if (result && !result.success) toast.error(result.error);
    });
  }

  return (
    <div className="grid gap-8">
      <BillingPeriodToggle period={period} onChange={setPeriod} disabled={isPending} />
      <div className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <PricingCard
          plan={FREE_PLAN}
          price={FREE_PLAN_PRICE}
          headingLevel="h2"
          action={
            <Button variant="outline" size="lg" className={ACTION_CLASSES} disabled>
              Current plan
            </Button>
          }
        />
        <PricingCard
          plan={PRO_PLAN}
          price={getProPlanPrice(period)}
          headingLevel="h2"
          action={
            <Button
              size="lg"
              className={cn(ACTION_CLASSES, GRADIENT_BUTTON)}
              onClick={upgrade}
              disabled={isPending}
            >
              <Sparkles />
              {isPending ? "Redirecting to checkout…" : `Upgrade to Pro (${period})`}
            </Button>
          }
        />
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Secure payment with Stripe. Change plans or cancel anytime from Settings → Billing.
      </p>
    </div>
  );
}
