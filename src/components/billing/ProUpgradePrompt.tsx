import Link from "next/link";
import { Check, Lock, Sparkles } from "lucide-react";

import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getItemTypeLabel } from "@/lib/constants/item-types";
import { PRO_PLAN } from "@/lib/constants/homepage";
import { getProPlanPrice } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const BILLING_HREF = "/settings#billing";

interface ProUpgradePromptProps {
  /** The Pro-only item type the user tried to open, e.g. "file" or "image". */
  typeName: string;
}

/** Shown instead of a Pro-only type's list (files, images) to users without Pro access. */
export function ProUpgradePrompt({ typeName }: ProUpgradePromptProps) {
  const label = getItemTypeLabel(typeName);
  const monthly = getProPlanPrice("monthly");
  const yearly = getProPlanPrice("yearly");

  return (
    <Card className="mx-auto w-full max-w-xl items-center gap-6 px-6 py-10 text-center sm:px-10">
      <div className="relative">
        <TypeIcon typeName={typeName} size="md" />
        <span className="absolute -right-2 -bottom-2 flex size-5 items-center justify-center rounded-full border bg-background">
          <Lock className="size-3" aria-hidden />
        </span>
      </div>

      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{label} are a Pro feature</h1>
        <p className="text-sm text-muted-foreground">
          Upgrade to DevStash Pro to upload and keep {label.toLowerCase()} alongside your snippets, prompts
          and notes.
        </p>
      </div>

      <ul className="grid w-full gap-2 text-left text-sm">
        {PRO_PLAN.features.map((feature) => (
          <li key={feature} className="flex items-start gap-2">
            <Check className="mt-0.5 size-4 shrink-0 text-link" aria-hidden />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <p className="text-sm text-muted-foreground">
        {monthly.amount}
        {monthly.period} or {yearly.amount}
        {yearly.period} ({yearly.note})
      </p>

      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <Link href={BILLING_HREF} className={cn(buttonVariants({ size: "lg" }))}>
          <Sparkles />
          Upgrade to Pro
        </Link>
        <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
          Back to dashboard
        </Link>
      </div>
    </Card>
  );
}
