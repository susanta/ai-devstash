import Link from "next/link";
import { Layers, Search } from "lucide-react";
import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { SidebarToggle } from "@/components/layout/SidebarToggle";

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

      <div className="relative mx-auto w-full max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search items, tags, collections..."
          className="h-9 pr-12 pl-8"
        />
        <Kbd className="absolute top-1/2 right-2 hidden -translate-y-1/2 sm:inline-flex">
          ⌘K
        </Kbd>
      </div>

      <div className="flex items-center gap-2">
        <NewCollectionDialog />
        <NewItemDialog />
      </div>
    </header>
  );
}
