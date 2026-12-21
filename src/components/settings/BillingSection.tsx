import { Suspense } from "react";
import { CreditCard } from "lucide-react";

import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { BillingActions } from "@/components/settings/BillingActions";
import { CheckoutStatus } from "@/components/settings/CheckoutStatus";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getBillingUser } from "@/lib/db/billing";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/pricing";

/** Current plan, free-plan usage, and Upgrade / Manage billing. Linked as /settings#billing. */
export async function BillingSection({ userId }: { userId: string }) {
  const [user, items, collections] = await Promise.all([
    getBillingUser(userId),
    getItemStats(userId),
    getCollectionStats(userId),
  ]);
  if (!user) return null;

  return (
    <section id="billing" className="scroll-mt-20">
      <SectionHeader title="Billing" icon={CreditCard} />
      <Card className="gap-4 px-6">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium">Current plan</p>
          <Badge variant={user.isPro ? "default" : "outline"}>{user.isPro ? "Pro" : "Free"}</Badge>
        </div>
        {!user.isPro && (
          <p className="text-sm text-muted-foreground">
            {items.totalItems} / {FREE_ITEM_LIMIT} items · {collections.totalCollections} /{" "}
            {FREE_COLLECTION_LIMIT} collections
          </p>
        )}
        <Suspense fallback={null}>
          <CheckoutStatus isPro={user.isPro} />
        </Suspense>
        <BillingActions isPro={user.isPro} hasBillingAccount={user.stripeCustomerId !== null} />
      </Card>
    </section>
  );
}
