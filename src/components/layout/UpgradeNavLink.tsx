import Link from "next/link";
import { connection } from "next/server";
import { Sparkles } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { UPGRADE_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { getUserIsPro } from "@/lib/db/users";
import { cn } from "@/lib/utils";

/**
 * Subtle (ghost) "Upgrade" link in the top bar, only for signed-in users who aren't Pro.
 * Icon-only below `md` so the bar still fits a phone. Render inside <Suspense>.
 */
export async function UpgradeNavLink() {
  // Per-request data: never read the session during prerender.
  await connection();
  const userId = await getSessionUserId();
  if (!userId || (await getUserIsPro(userId))) return null;

  return (
    <Link
      href={UPGRADE_PATH}
      aria-label="Upgrade to Pro"
      className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "text-muted-foreground hover:text-foreground")}
    >
      <Sparkles className="text-prompt" />
      <span className="hidden md:inline">Upgrade</span>
    </Link>
  );
}
