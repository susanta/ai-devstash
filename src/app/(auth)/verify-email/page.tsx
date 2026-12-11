import { Suspense } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, Clock } from "lucide-react";

import { AuthCard } from "@/components/auth/AuthCard";
import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { VerifyEmailStatus } from "@/lib/auth/email-verification";
import { SIGN_IN_PATH } from "@/lib/auth/routes";

const STATUS_CONTENT: Record<VerifyEmailStatus, { title: string; message: string }> = {
  success: {
    title: "Email verified",
    message: "Your email is verified. You can now sign in to DevStash.",
  },
  expired: {
    title: "Link expired",
    message: "This verification link has expired. Enter your email to get a new one.",
  },
  invalid: {
    title: "Invalid link",
    message:
      "This verification link is invalid or has already been used. If your email isn't verified yet, request a new link.",
  },
};

function parseStatus(value: unknown): VerifyEmailStatus {
  return value === "success" || value === "expired" ? value : "invalid";
}

async function VerifyEmailResult({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const status = parseStatus((await searchParams).status);
  const { title, message } = STATUS_CONTENT[status];
  const Icon = status === "success" ? CircleCheck : status === "expired" ? Clock : CircleX;

  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3">
        <Icon
          className={
            status === "success" ? "size-5 shrink-0 text-emerald-500" : "size-5 shrink-0 text-destructive"
          }
        />
        <div className="grid gap-1">
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
      {status === "success" ? (
        <Link href={SIGN_IN_PATH} className={buttonVariants({ className: "w-full" })}>
          Sign in
        </Link>
      ) : (
        <ResendVerificationForm />
      )}
    </div>
  );
}

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <AuthCard
      title="Email verification"
      description="Confirm your DevStash account"
      footer={
        <Link href={SIGN_IN_PATH} className="font-medium text-foreground hover:underline">
          Back to sign in
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="h-24 w-full" />}>
        <VerifyEmailResult searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
