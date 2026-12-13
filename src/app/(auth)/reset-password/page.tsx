import { Suspense } from "react";
import Link from "next/link";
import { CircleX, Clock } from "lucide-react";

import { AuthCard } from "@/components/auth/AuthCard";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPasswordResetTokenStatus } from "@/lib/auth/password-reset";
import { FORGOT_PASSWORD_PATH, SIGN_IN_PATH } from "@/lib/auth/routes";

const LINK_PROBLEMS = {
  expired: { title: "Link expired", message: "This reset link has expired. Request a new one." },
  invalid: {
    title: "Invalid link",
    message: "This reset link is invalid or has already been used. Request a new one.",
  },
} as const;

async function ResetPasswordContent({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  const status =
    typeof token === "string" && token ? await getPasswordResetTokenStatus(token) : "invalid";

  if (status === "valid" && typeof token === "string") {
    return <ResetPasswordForm token={token} />;
  }

  const { title, message } = LINK_PROBLEMS[status === "expired" ? "expired" : "invalid"];
  const Icon = status === "expired" ? Clock : CircleX;

  return (
    <div className="grid gap-4">
      <div className="flex items-start gap-3">
        <Icon className="size-5 shrink-0 text-destructive" />
        <div className="grid gap-1">
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
      <Link href={FORGOT_PASSWORD_PATH} className={buttonVariants({ className: "w-full" })}>
        Request a new link
      </Link>
    </div>
  );
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <AuthCard
      title="Reset password"
      description="Choose a new password for your DevStash account"
      footer={
        <Link href={SIGN_IN_PATH} className="font-medium text-foreground hover:underline">
          Back to sign in
        </Link>
      }
    >
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
