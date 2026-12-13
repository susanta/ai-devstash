"use client";

import Link from "next/link";
import { useActionState } from "react";

import { signInWithCredentials, type SignInState } from "@/actions/auth";
import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { Button } from "@/components/ui/button";
import { getInlineError, useRateLimitToast } from "@/hooks/use-rate-limit-toast";
import { FORGOT_PASSWORD_PATH } from "@/lib/auth/routes";

interface SignInFormProps {
  callbackUrl: string;
}

const INITIAL_STATE: SignInState = { success: false };

export function SignInForm({ callbackUrl }: SignInFormProps) {
  const [state, formAction, isPending] = useActionState(signInWithCredentials, INITIAL_STATE);
  useRateLimitToast(state);

  return (
    <>
      <form action={formAction} className="grid gap-4" noValidate>
        {/* Autofill extensions add attributes (e.g. wfd-id) to inputs before hydration. */}
        <input type="hidden" name="callbackUrl" value={callbackUrl} suppressHydrationWarning />
        <FormAlert message={getInlineError(state)} />
        <FormField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={state.email}
          errors={state.fieldErrors?.email}
          required
        />
        <FormField
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          errors={state.fieldErrors?.password}
          required
        />
        <Link
          href={FORGOT_PASSWORD_PATH}
          className="-mt-2 justify-self-end text-xs text-muted-foreground hover:text-foreground hover:underline"
        >
          Forgot password?
        </Link>
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Signing in..." : "Sign in"}
        </Button>
      </form>
      {state.needsVerification && state.email && <ResendVerificationForm email={state.email} />}
    </>
  );
}
