"use client";

import { useId, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface FormFieldProps extends Omit<ComponentProps<typeof Input>, "id"> {
  name: string;
  label: string;
  errors?: string[];
}

// Ids come from useId: Next keeps previously visited pages mounted (hidden),
// so fixed ids like "email" would collide between /sign-in and /register.
export function FormField({ name, label, errors, ...inputProps }: FormFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const error = errors?.[0];

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
        // Autofill/password-manager extensions add attributes (e.g. wfd-id) before hydration.
        suppressHydrationWarning
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
