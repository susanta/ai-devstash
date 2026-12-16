import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";

interface ItemFormFieldProps {
  id: string;
  label: string;
  errors?: string[];
  hint?: string;
  children: ReactNode;
}

/** Label, input and the first error (or a hint) for the item create and edit forms. */
export function ItemFormField({ id, label, errors, hint, children }: ItemFormFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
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
