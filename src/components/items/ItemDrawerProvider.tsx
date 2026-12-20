"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import { ItemDrawer, type ItemDrawerState } from "@/components/items/ItemDrawer";
import type { ItemDetail } from "@/types/item";

interface ItemDrawerContextValue {
  openItem: (itemId: string) => void;
}

const ItemDrawerContext = createContext<ItemDrawerContextValue | null>(null);

export function useItemDrawer(): ItemDrawerContextValue {
  const context = useContext(ItemDrawerContext);
  if (!context) throw new Error("useItemDrawer must be used inside ItemDrawerProvider");
  return context;
}

async function fetchItem(itemId: string, signal: AbortSignal): Promise<ItemDetail> {
  const response = await fetch(`/api/items/${encodeURIComponent(itemId)}`, { signal });
  if (!response.ok) {
    throw new Error(response.status === 404 ? "This item no longer exists." : "Couldn't load this item.");
  }
  return response.json();
}

/** Holds the item drawer's state so server-rendered item cards can open it by id. */
export function ItemDrawerProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<ItemDrawerState>({ status: "loading" });
  const [editing, setEditing] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const itemIdRef = useRef<string | null>(null);

  const openItem = useCallback((itemId: string) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    itemIdRef.current = itemId;

    setOpen(true);
    setEditing(false);
    setState({ status: "loading" });
    fetchItem(itemId, controller.signal)
      .then((item) => setState({ status: "ready", item }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : "Couldn't load this item.";
        setState({ status: "error", message });
      });
  }, []);

  const retry = useCallback(() => {
    if (itemIdRef.current) openItem(itemIdRef.current);
  }, [openItem]);

  const handleOpenChange = useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      requestRef.current?.abort();
      setEditing(false);
    }
  }, []);

  const handleSaved = useCallback((item: ItemDetail) => {
    setState({ status: "ready", item });
    setEditing(false);
  }, []);

  // Keep the open item in step after a favorite or pin toggle (only if it's still the item shown).
  const updateOpenItem = useCallback((itemId: string, changes: Partial<ItemDetail>) => {
    setState((current) =>
      current.status === "ready" && current.item.id === itemId
        ? { status: "ready", item: { ...current.item, ...changes } }
        : current,
    );
  }, []);
  const handleFavoriteSaved = useCallback(
    (itemId: string, isFavorite: boolean) => updateOpenItem(itemId, { isFavorite }),
    [updateOpenItem],
  );
  const handlePinSaved = useCallback(
    (itemId: string, isPinned: boolean) => updateOpenItem(itemId, { isPinned }),
    [updateOpenItem],
  );

  return (
    <ItemDrawerContext.Provider value={{ openItem }}>
      {children}
      <ItemDrawer
        open={open}
        onOpenChange={handleOpenChange}
        state={state}
        onRetry={retry}
        editing={editing}
        onEdit={() => setEditing(true)}
        onCancelEdit={() => setEditing(false)}
        onSaved={handleSaved}
        onDeleted={() => handleOpenChange(false)}
        onFavoriteSaved={handleFavoriteSaved}
        onPinSaved={handlePinSaved}
      />
    </ItemDrawerContext.Provider>
  );
}
