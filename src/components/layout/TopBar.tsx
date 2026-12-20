import Link from "next/link";
import { Layers, Star } from "lucide-react";
import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { SidebarToggle } from "@/components/layout/SidebarToggle";
import { SearchTrigger } from "@/components/search/SearchTrigger";
import { buttonVariants } from "@/components/ui/button";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-4 border-b bg-background px-4">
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

      <div className="flex items-center gap-2">
        {/* Favorites and New collection are icon-only below md so the bar still fits a phone. */}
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
