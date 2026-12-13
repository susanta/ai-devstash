"use client";

import { useActionState } from "react";

import { resendVerificationEmail, type ResendVerificationState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { getInlineError, useRateLimitToast } from "@/hooks/use-rate-limit-toast";

interface ResendVerificationFormProps {
  /** When set, the email is sent as a hidden field instead of asking for it. */
  email?: string;
}

const INITIAL_STATE: ResendVerificationState = { success: false };

export function ResendVerificationForm({ email }: ResendVerificationFormProps) {
  const [state, formAction, isPending] = useActionState(resendVerificationEmail, INITIAL_STATE);
  useRateLimitToast(state);

  return (
    <form action={formAction} className="grid gap-3" noValidate>
      {email ? (
        <input type="hidden" name="email" value={email} suppressHydrationWarning />
      ) : (
        <FormField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      )}
      <FormAlert message={getInlineError(state)} />
      {state.message && (
        <p role="status" className="text-sm text-muted-foreground">
          {state.message}
        </p>
      )}
      <Button type="submit" variant="outline" className="w-full" disabled={isPending}>
        {isPending ? "Sending..." : "Resend verification email"}
      </Button>
    </form>
  );
}
