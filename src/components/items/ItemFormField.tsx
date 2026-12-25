import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

interface ItemFormFieldProps {
  id: string;
  label: string;
  errors?: string[];
  hint?: string;
  /** Shown at the end of the label row, e.g. an icon button that fills the field. */
  action?: ReactNode;
  children: ReactNode;
}

/** Label, input and the first error (or a hint) for the item create and edit forms. */
export function ItemFormField({ id, label, errors, hint, action, children }: ItemFormFieldProps) {
  return (
    <div className="space-y-1.5">
      {action ? (
        <div className="flex min-h-7 items-center justify-between gap-2">
          <Label htmlFor={id}>{label}</Label>
          {action}
        </div>
      ) : (
        <Label htmlFor={id}>{label}</Label>
      )}
      {children}
      {errors?.length ? (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {errors[0]}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
