"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { changePassword, type ChangePasswordState } from "@/actions/profile";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";

const INITIAL_STATE: ChangePasswordState = { success: false };

export function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(changePassword, INITIAL_STATE);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <FormField
        name="currentPassword"
        label="Current password"
        type="password"
        autoComplete="current-password"
        errors={state.fieldErrors?.currentPassword}
        required
      />
      <FormField
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        errors={state.fieldErrors?.password}
        required
      />
      <FormField
        name="confirmPassword"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        errors={state.fieldErrors?.confirmPassword}
        required
      />
      <p className="text-xs text-muted-foreground">
        You&apos;ll be signed out everywhere and can sign in again with your new password.
      </p>
      <Button type="submit" className="justify-self-start" disabled={isPending}>
        {isPending ? "Updating..." : "Update password"}
      </Button>
    </form>
  );
}
