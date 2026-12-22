import { Suspense } from "react";
import Link from "next/link";
import { Layers, Star } from "lucide-react";
import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { SidebarToggle } from "@/components/layout/SidebarToggle";
import { UpgradeNavLink } from "@/components/layout/UpgradeNavLink";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { buttonVariants } from "@/components/ui/button";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-3 sm:gap-4 sm:px-4">
      <div className="flex items-center gap-2 md:w-56">
        <SidebarToggle />
        <Link
          href="/dashboard"
          aria-label="DevStash dashboard"
          className="flex items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Layers className="size-4" />
          </div>
          <span className="hidden font-semibold sm:inline">DevStash</span>
        </Link>
      </div>

      <SearchTrigger />

      <div className="flex items-center gap-1 sm:gap-2">
        {/* Upgrade (free users only), Favorites and New collection are icon-only below md; tighter gaps below sm keep the bar on a 360px phone. */}
        <Suspense fallback={null}>
          <UpgradeNavLink />
        </Suspense>
        <Link
          href="/favorites"
          aria-label="Favorites"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          <Star />
          <span className="hidden md:inline">Favorites</span>
        </Link>
        <NewCollectionDialog compact />
        <NewItemDialog />
      </div>
    </header>
  );
}
