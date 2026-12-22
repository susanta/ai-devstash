"use client";

import Link from "next/link";
import { CreditCard, Sparkles } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { openBillingPortal } from "@/actions/billing";
import { Button, buttonVariants } from "@/components/ui/button";
import { UPGRADE_PATH } from "@/lib/auth/routes";

interface BillingActionsProps {
  isPro: boolean;
  /** True once the user has a Stripe customer (they've started checkout or subscribed before). */
  hasBillingAccount: boolean;
}

/**
 * Upgrade (free users: goes to /upgrade to pick a plan) and Manage billing (anyone with a
 * Stripe customer; redirects to the Stripe portal, so only failures come back).
 */
export function BillingActions({ isPro, hasBillingAccount }: BillingActionsProps) {
  const [isPending, startTransition] = useTransition();

  function manageBilling() {
    startTransition(async () => {
      const result = await openBillingPortal();
      if (result && !result.success) toast.error(result.error);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {!isPro && (
        <Link href={UPGRADE_PATH} className={buttonVariants()}>
          <Sparkles />
          Upgrade to Pro
        </Link>
      )}
      {(isPro || hasBillingAccount) && (
        <Button variant="outline" onClick={manageBilling} disabled={isPending}>
          <CreditCard />
          {isPending ? "Opening billing…" : "Manage billing"}
        </Button>
      )}
    </div>
  );
}
