"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { CommandPalette } from "@/components/search/CommandPalette";
import { useSearchData } from "@/hooks/use-search-data";
import { isCommandPaletteShortcut } from "@/lib/keyboard";
import type { SearchCollection, SearchItem } from "@/types/search";

interface CommandPaletteContextValue {
  openPalette: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue | null>(null);

export function useCommandPalette(): CommandPaletteContextValue {
  const context = useContext(CommandPaletteContext);
  if (!context) throw new Error("useCommandPalette must be used inside CommandPaletteProvider");
  return context;
}

/**
 * Holds the command palette for the signed-in app: loads the search data when the shell mounts,
 * opens on Cmd/Ctrl+K or `openPalette`, and opens items in the drawer or collections by route.
 * Must sit inside `ItemDrawerProvider`.
 */
export function CommandPaletteProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { openItem } = useItemDrawer();
  const { data, error, isLoading, refresh } = useSearchData();
  const [open, setOpen] = useState(false);

  // Reopening refreshes the data in the background, so items saved since the last load show up.
  const handleOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);
      if (next) refresh();
    },
    [refresh],
  );

  const openPalette = useCallback(() => handleOpenChange(true), [handleOpenChange]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isCommandPaletteShortcut(event)) return;
      event.preventDefault();
      handleOpenChange(!open);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, handleOpenChange]);

  function handleSelectItem(item: SearchItem) {
    setOpen(false);
    openItem(item.id);
  }

  function handleSelectCollection(collection: SearchCollection) {
    setOpen(false);
    router.push(`/collections/${collection.id}`);
  }

  return (
    <CommandPaletteContext.Provider value={{ openPalette }}>
      {children}
      <CommandPalette
        open={open}
        onOpenChange={handleOpenChange}
        data={data}
        error={error}
        isLoading={isLoading}
        onRetry={refresh}
        onSelectItem={handleSelectItem}
        onSelectCollection={handleSelectCollection}
      />
    </CommandPaletteContext.Provider>
  );
}
