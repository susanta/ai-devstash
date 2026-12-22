import type { ReactNode } from "react";
import Link from "next/link";
import { Checklist } from "@/components/home/Checklist";
import { GRADIENT_BG, GRADIENT_BUTTON } from "@/components/home/styles";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Plan } from "@/lib/constants/homepage";
import { cn } from "@/lib/utils";

interface PricingCardProps {
  plan: Plan;
  price: { amount: string; period: string; note?: string };
  /** Replaces the plan's CTA link, e.g. a Checkout button or a "Current plan" label on /upgrade. */
  action?: ReactNode;
  /** Optional heading level for the plan name (homepage uses h3 under the section's h2). */
  headingLevel?: "h2" | "h3";
}

export function PricingCard({ plan, price, action, headingLevel = "h3" }: PricingCardProps) {
  const Heading = headingLevel;
  return (
    <Card
      className={cn(
        "relative h-full gap-0 overflow-visible p-8",
        plan.featured && "shadow-2xl shadow-prompt/20 ring-2 ring-prompt/60",
      )}
    >
      {plan.featured && (
        <Badge
          className={cn(
            "absolute -top-3 left-1/2 -translate-x-1/2 text-white",
            GRADIENT_BG,
          )}
        >
          Most Popular
        </Badge>
      )}
      <Heading className="text-xl font-semibold">{plan.name}</Heading>
      <p className="mt-4 flex items-baseline gap-1">
        <span className="text-4xl font-bold tracking-tight">
          {price.amount}
        </span>
        <span className="text-muted-foreground">{price.period}</span>
      </p>
      {/* Reserve the note's line on every card so the plans stay aligned. */}
      <p
        className="mt-1 min-h-5 text-sm text-muted-foreground"
        aria-live="polite"
      >
        {price.note}
      </p>
      <p className="mt-4 mb-6 text-muted-foreground">{plan.description}</p>
      <div className="mb-8 flex-1">
        <Checklist items={plan.features} compact />
      </div>
      {action ?? (
        <Link
          href={plan.cta.href}
          className={cn(
            buttonVariants({
              variant: plan.featured ? "default" : "outline",
              size: "lg",
            }),
            "h-11 w-full",
            plan.featured && GRADIENT_BUTTON,
          )}
        >
          {plan.cta.label}
        </Link>
      )}
    </Card>
  );
}
