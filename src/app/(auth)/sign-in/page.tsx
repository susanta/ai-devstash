import { Suspense } from "react";
import Link from "next/link";

import { AuthCard, AuthDivider } from "@/components/auth/AuthCard";
import { FormAlert } from "@/components/auth/FormAlert";
import { GitHubSignInButton } from "@/components/auth/GitHubSignInButton";
import { SignInForm } from "@/components/auth/SignInForm";
import { Skeleton } from "@/components/ui/skeleton";
import {
  PASSWORD_RESET_SUCCESS_PARAM,
  REGISTER_PATH,
  SESSION_EXPIRED_ERROR,
  getSafeCallbackUrl,
} from "@/lib/auth/routes";

const SIGN_IN_ERRORS: Record<string, string> = {
  [SESSION_EXPIRED_ERROR]: "Your session has expired, please sign in again",
  CredentialsSignin: "Invalid email or password",
  OAuthAccountNotLinked:
    "This email is already registered with another sign-in method. Use that method to sign in.",
};

const DEFAULT_SIGN_IN_ERROR = "Sign in failed. Please try again.";

function getSignInErrorMessage(code: unknown): string | undefined {
  if (typeof code !== "string" || !code) return undefined;
  return SIGN_IN_ERRORS[code] ?? DEFAULT_SIGN_IN_ERROR;
}

async function SignInContent({ searchParams }: Pick<PageProps<"/sign-in">, "searchParams">) {
  const params = await searchParams;
  const safeCallbackUrl = getSafeCallbackUrl(params.callbackUrl);
  const passwordWasReset = params[PASSWORD_RESET_SUCCESS_PARAM] === "success";

  return (
    <>
      {passwordWasReset && (
        <p
          role="status"
          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-500"
        >
          Password updated. Sign in with your new password.
        </p>
      )}
      <FormAlert message={getSignInErrorMessage(params.error)} />
      <GitHubSignInButton callbackUrl={safeCallbackUrl} />
      <AuthDivider />
      <SignInForm callbackUrl={safeCallbackUrl} />
    </>
  );
}

function SignInSkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
    </div>
  );
}

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthCard
      title="Sign in"
      description="Welcome back to DevStash"
      footer={
        <p>
          Don&apos;t have an account?{" "}
          <Link href={REGISTER_PATH} className="font-medium text-foreground hover:underline">
            Register
          </Link>
        </p>
      }
    >
      <Suspense fallback={<SignInSkeleton />}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
