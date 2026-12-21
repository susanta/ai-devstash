"use client";

import { CreditCard, Sparkles } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";

import { openBillingPortal, startCheckout, type BillingActionResult } from "@/actions/billing";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getProPlanPrice, getYearlySavingsPercent, type BillingPeriod } from "@/lib/pricing";

interface BillingActionsProps {
  isPro: boolean;
  /** True once the user has a Stripe customer (they've started checkout or subscribed before). */
  hasBillingAccount: boolean;
}

/**
 * Upgrade (free users: monthly/yearly toggle + Checkout) and Manage billing (anyone with a
 * Stripe customer). Both actions redirect to Stripe on success, so only failures come back.
 */
export function BillingActions({ isPro, hasBillingAccount }: BillingActionsProps) {
  const id = useId();
  const [period, setPeriod] = useState<BillingPeriod>("monthly");
  const [isPending, startTransition] = useTransition();
  const price = getProPlanPrice(period);

  function run(action: () => Promise<BillingActionResult>) {
    startTransition(async () => {
      const result = await action();
      if (result && !result.success) toast.error(result.error);
    });
  }

  return (
    <div className="grid gap-4">
      {!isPro && (
        <div className="grid gap-3 rounded-lg border bg-muted/30 p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Switch
              id={`${id}-yearly`}
              checked={period === "yearly"}
              onCheckedChange={(yearly) => setPeriod(yearly ? "yearly" : "monthly")}
              disabled={isPending}
            />
            <Label htmlFor={`${id}-yearly`}>
              Bill yearly
              <span className="ml-1 rounded-full bg-link/15 px-2 py-0.5 text-xs font-medium text-link">
                Save {getYearlySavingsPercent()}%
              </span>
            </Label>
          </div>
          <p className="text-sm">
            <span className="text-2xl font-semibold">{price.amount}</span>
            <span className="text-muted-foreground">{price.period}</span>
            <span className="block text-xs text-muted-foreground">{price.note}</span>
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {!isPro && (
          <Button onClick={() => run(() => startCheckout(period))} disabled={isPending}>
            <Sparkles />
            {isPending ? "Redirecting…" : "Upgrade to Pro"}
          </Button>
        )}
        {(isPro || hasBillingAccount) && (
          <Button variant="outline" onClick={() => run(openBillingPortal)} disabled={isPending}>
            <CreditCard />
            Manage billing
          </Button>
        )}
      </div>
    </div>
  );
}
