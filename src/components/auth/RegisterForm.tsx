"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { FormAlert } from "@/components/auth/FormAlert";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { registerSchema } from "@/lib/validations/auth";

type FieldErrors = Partial<Record<"name" | "email" | "password" | "confirmPassword", string[]>>;

interface RegisterErrorResponse {
  success: false;
  error: string;
  fieldErrors?: FieldErrors;
}

interface RegisterSuccessResponse {
  success: true;
  data: { email: string; verificationRequired: boolean; verificationEmailSent: boolean };
}

const GENERIC_ERROR = "Something went wrong. Please try again.";

function showRegisteredToast({
  email,
  verificationRequired,
  verificationEmailSent,
}: RegisterSuccessResponse["data"]) {
  if (!verificationRequired) {
    toast.success("Account created", { description: "You can sign in now." });
    return;
  }
  if (verificationEmailSent) {
    toast.success("Check your email", {
      description: `We sent a verification link to ${email}. Verify your email, then sign in.`,
      duration: 8000,
    });
    return;
  }
  toast.warning("Account created", {
    description:
      "We couldn't send the verification email. Sign in to request a new verification link.",
    duration: 8000,
  });
}

export function RegisterForm() {
  const router = useRouter();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string>();
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);

    const values = Object.fromEntries(new FormData(event.currentTarget));
    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setFieldErrors({});
    setIsPending(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (response.ok) {
        const { data } = (await response.json()) as RegisterSuccessResponse;
        showRegisteredToast(data);
        router.push(SIGN_IN_PATH);
        return;
      }

      const body = (await response.json()) as RegisterErrorResponse;
      if (response.status === 429) {
        toast.error(body.error);
        return;
      }
      setFieldErrors(body.fieldErrors ?? {});
      setError(body.error);
    } catch {
      setError(GENERIC_ERROR);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
      <FormAlert message={error} />
      <FormField name="name" label="Name" autoComplete="name" errors={fieldErrors.name} required />
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        errors={fieldErrors.email}
        required
      />
      <FormField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        errors={fieldErrors.password}
        required
      />
      <FormField
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        errors={fieldErrors.confirmPassword}
        required
      />
      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
