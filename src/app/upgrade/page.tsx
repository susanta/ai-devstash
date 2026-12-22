import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, CreditCard } from "lucide-react";

import { UpgradePlans } from "@/components/billing/UpgradePlans";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { getUserIsPro } from "@/lib/db/users";

export const metadata: Metadata = {
  title: "Upgrade to Pro — DevStash",
};

/** Plans and checkout for free users; Pro users are pointed to billing instead. */
async function UpgradeContent() {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  if (await getUserIsPro(userId)) {
    return (
      <Card className="mx-auto w-full max-w-xl items-center gap-4 px-6 py-10 text-center">
        <BadgeCheck className="size-10 text-link" aria-hidden />
        <h2 className="text-xl font-semibold">You&apos;re already on Pro</h2>
        <p className="text-sm text-muted-foreground">
          Change your plan, update your payment method or see invoices in billing.
        </p>
        <Link href="/settings#billing" className={buttonVariants({ variant: "outline", size: "lg" })}>
          <CreditCard />
          Manage billing
        </Link>
      </Card>
    );
  }

  return <UpgradePlans />;
}

function UpgradeContentSkeleton() {
  return (
    <div className="grid gap-8">
      <Skeleton className="mx-auto h-6 w-56" />
      <div className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <Skeleton className="h-112 w-full rounded-xl" />
        <Skeleton className="h-112 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function UpgradePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
      <header className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Upgrade to DevStash Pro</h1>
        <p className="mt-2 text-muted-foreground">
          Unlimited items and collections, file and image uploads, and AI features.
        </p>
      </header>
      <Suspense fallback={<UpgradeContentSkeleton />}>
        <UpgradeContent />
      </Suspense>
    </div>
  );
}
