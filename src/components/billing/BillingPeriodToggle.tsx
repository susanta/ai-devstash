"use client";

import { useId, type ReactNode } from "react";

import { Switch } from "@/components/ui/switch";
import { getYearlySavingsPercent, type BillingPeriod } from "@/lib/pricing";
import { cn } from "@/lib/utils";

interface BillingPeriodToggleProps {
  period: BillingPeriod;
  onChange: (period: BillingPeriod) => void;
  disabled?: boolean;
  className?: string;
}

/** "Monthly ⟷ Yearly (Save N%)" switch, used by the homepage pricing and /upgrade. */
export function BillingPeriodToggle({ period, onChange, disabled = false, className }: BillingPeriodToggleProps) {
  const yearlyLabelId = useId();

  return (
    <div className={cn("flex items-center justify-center gap-3 text-sm", className)}>
      <PeriodLabel active={period === "monthly"} disabled={disabled} onSelect={() => onChange("monthly")}>
        Monthly
      </PeriodLabel>
      <Switch
        checked={period === "yearly"}
        onCheckedChange={(yearly) => onChange(yearly ? "yearly" : "monthly")}
        aria-labelledby={yearlyLabelId}
        disabled={disabled}
      />
      <PeriodLabel
        id={yearlyLabelId}
        active={period === "yearly"}
        disabled={disabled}
        onSelect={() => onChange("yearly")}
      >
        Yearly{" "}
        <span className="ml-1 rounded-full bg-link/15 px-2 py-0.5 text-xs font-medium text-link">
          Save {getYearlySavingsPercent()}%
        </span>
      </PeriodLabel>
    </div>
  );
}

interface PeriodLabelProps {
  id?: string;
  active: boolean;
  disabled: boolean;
  onSelect: () => void;
  children: ReactNode;
}

/** Clickable label beside the switch (the switch itself stays the keyboard control). */
function PeriodLabel({ id, active, disabled, onSelect, children }: PeriodLabelProps) {
  return (
    <span
      id={id}
      onClick={disabled ? undefined : onSelect}
      className={cn(
        "transition-colors select-none",
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
        active ? "font-medium text-foreground" : "text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}
