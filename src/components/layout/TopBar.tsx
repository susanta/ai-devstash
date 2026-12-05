import { FolderPlus, Layers, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { SidebarToggle } from "@/components/layout/SidebarToggle";

export function TopBar() {
  return (
    <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-4 border-b bg-background px-4">
      <div className="flex items-center gap-2 md:w-56">
        <SidebarToggle />
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Layers className="size-4" />
        </div>
        <span className="hidden font-semibold sm:inline">DevStash</span>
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
        <Button variant="outline" size="lg" className="hidden md:inline-flex">
          <FolderPlus />
          New collection
        </Button>
        <Button size="lg">
          <Plus />
          <span className="hidden sm:inline">New item</span>
        </Button>
      </div>
    </header>
  );
}
