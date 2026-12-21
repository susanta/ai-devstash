"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

interface CheckoutStatusProps {
  isPro: boolean;
}

/**
 * Feedback after returning from Stripe Checkout (`?checkout=success|canceled`). Pro is set
 * by the webhook, which may land a moment after the redirect, so success shows a notice
 * until the page (reloaded or refreshed) reports Pro.
 */
export function CheckoutStatus({ isPro }: CheckoutStatusProps) {
  const status = useSearchParams().get("checkout");
  const toasted = useRef(false);

  useEffect(() => {
    if (status !== "canceled" || toasted.current) return;
    // Deferred a tick: on first load this effect runs before the root <Toaster> subscribes.
    const timer = setTimeout(() => {
      toasted.current = true;
      toast("Checkout canceled. You're still on the Free plan.");
    }, 0);
    return () => clearTimeout(timer);
  }, [status]);

  if (status !== "success" || isPro) return null;
  return (
    <p role="status" className="rounded-md border border-link/30 bg-link/10 px-3 py-2 text-sm">
      Processing your upgrade… refresh this page in a moment to see Pro.
    </p>
  );
}
