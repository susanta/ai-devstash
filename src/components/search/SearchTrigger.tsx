"use client";

import { Search } from "lucide-react";
import { useSyncExternalStore } from "react";

import { useCommandPalette } from "@/components/search/CommandPaletteProvider";
import { Kbd } from "@/components/ui/kbd";
import { isApplePlatform } from "@/lib/search";

function subscribe() {
  return () => {};
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: { platform?: string };
}

function getIsApple() {
  const nav = navigator as NavigatorWithUAData;
  return isApplePlatform(nav.userAgentData?.platform ?? nav.platform);
}

/** The top bar's search field: a button that looks like an input and opens the command palette. */
export function SearchTrigger() {
  const { openPalette } = useCommandPalette();
  // ⌘K on the server and Apple devices, Ctrl K elsewhere once hydrated.
  const isApple = useSyncExternalStore(subscribe, getIsApple, () => true);

  return (
    <button
      type="button"
      onClick={openPalette}
      aria-keyshortcuts={isApple ? "Meta+K" : "Control+K"}
      // Icon-only square below `sm` (the placeholder would truncate to "Sea…"), full field from `sm`.
      className="relative mx-auto flex size-9 shrink-0 items-center rounded-lg border border-input bg-transparent text-left text-sm text-muted-foreground transition-colors outline-none hover:bg-input/30 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-full sm:max-w-md sm:min-w-0 sm:shrink sm:pr-12 sm:pl-8 dark:bg-input/30"
    >
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
      <span className="sr-only sm:not-sr-only sm:truncate">Search items and collections...</span>
      <Kbd className="absolute top-1/2 right-2 hidden -translate-y-1/2 sm:inline-flex">
        {isApple ? "⌘K" : "Ctrl K"}
      </Kbd>
    </button>
  );
}
