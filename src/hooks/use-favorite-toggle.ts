"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import type { FavoriteResult } from "@/types/favorite";

interface UseFavoriteToggleOptions {
  /** The saved state, e.g. from server-rendered props; local state follows it when it changes. */
  isFavorite: boolean;
  /** Saves the new state (a server action). */
  save: (isFavorite: boolean) => Promise<FavoriteResult>;
  /** Called after a successful save, for client state that a refresh doesn't reach (the item drawer). */
  onSaved?: (isFavorite: boolean) => void;
}

const SAVE_ERROR = "Could not update this favorite. Please try again.";

/**
 * Favorite toggle with an immediate local update: saves, then toasts and refreshes the page's
 * server data on success, or switches back with an error toast on failure.
 */
export function useFavoriteToggle({ isFavorite, save, onSaved }: UseFavoriteToggleOptions) {
  const router = useRouter();
  const [favorite, setFavorite] = useState(isFavorite);
  const [savedFavorite, setSavedFavorite] = useState(isFavorite);
  const [pending, setPending] = useState(false);

  // Follow the saved state when it changes from outside (refresh, another item in the drawer).
  if (isFavorite !== savedFavorite) {
    setSavedFavorite(isFavorite);
    setFavorite(isFavorite);
  }

  async function toggle() {
    if (pending) return;
    const next = !favorite;
    setFavorite(next);
    setPending(true);

    try {
      const result = await save(next);
      if (!result.success) {
        setFavorite(!next);
        toast.error(result.error);
        return;
      }
      toast.success(next ? "Added to favorites" : "Removed from favorites");
      onSaved?.(next);
      router.refresh();
    } catch {
      setFavorite(!next);
      toast.error(SAVE_ERROR);
    } finally {
      setPending(false);
    }
  }

  return { isFavorite: favorite, pending, toggle };
}
