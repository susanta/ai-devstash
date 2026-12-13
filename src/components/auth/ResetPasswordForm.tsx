"use client";

import Link from "next/link";
import { useActionState } from "react";

import { resetPassword, type ResetPasswordState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button, buttonVariants } from "@/components/ui/button";
import { getInlineError, useRateLimitToast } from "@/hooks/use-rate-limit-toast";
import { FORGOT_PASSWORD_PATH } from "@/lib/auth/routes";

interface ResetPasswordFormProps {
  token: string;
}

const INITIAL_STATE: ResetPasswordState = { success: false };

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction, isPending] = useActionState(resetPassword, INITIAL_STATE);
  useRateLimitToast(state);

  if (state.linkInvalid) {
    return (
      <div className="grid gap-4">
        <FormAlert message={state.error} />
        <Link href={FORGOT_PASSWORD_PATH} className={buttonVariants({ className: "w-full" })}>
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <input type="hidden" name="token" value={token} suppressHydrationWarning />
      <FormAlert message={getInlineError(state) ?? state.fieldErrors?.token?.[0]} />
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
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Saving..." : "Set new password"}
      </Button>
    </form>
  );
}
