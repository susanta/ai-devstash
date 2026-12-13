"use client";

import { useActionState, useState } from "react";
import { MailCheck } from "lucide-react";

import { requestPasswordReset, type PasswordResetRequestState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { getInlineError, useRateLimitToast } from "@/hooks/use-rate-limit-toast";

const INITIAL_STATE: PasswordResetRequestState = { success: false };

interface ResetRequestSentProps {
  message?: string;
  onTryDifferentEmail: () => void;
}

function ResetRequestSent({ message, onTryDifferentEmail }: ResetRequestSentProps) {
  return (
    <div className="grid gap-4">
      <div role="status" className="flex items-start gap-3">
        <MailCheck className="size-5 shrink-0 text-emerald-500" />
        <div className="grid gap-1">
          <p className="font-medium">Check your email</p>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        Didn&apos;t receive the email? Check the spam folder or try again.
      </p>
      <Button type="button" variant="outline" className="w-full" onClick={onTryDifferentEmail}>
        Try a different email
      </Button>
    </div>
  );
}

interface ResetRequestFormProps {
  onTryDifferentEmail: () => void;
}

function ResetRequestForm({ onTryDifferentEmail }: ResetRequestFormProps) {
  const [state, formAction, isPending] = useActionState(requestPasswordReset, INITIAL_STATE);
  useRateLimitToast(state);

  if (state.success) {
    return <ResetRequestSent message={state.message} onTryDifferentEmail={onTryDifferentEmail} />;
  }

  return (
    <form action={formAction} className="grid gap-4" noValidate>
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        required
      />
      <FormAlert message={getInlineError(state)} />
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Sending..." : "Send reset link"}
      </Button>
    </form>
  );
}

export function ForgotPasswordForm() {
  // Changing the key remounts the form, which clears its action state and shows the email input again.
  const [formKey, setFormKey] = useState(0);

  return (
    <ResetRequestForm key={formKey} onTryDifferentEmail={() => setFormKey((key) => key + 1)} />
  );
}
