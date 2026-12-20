"use client";

import { useOptimisticToggle } from "@/hooks/use-optimistic-toggle";
import type { FavoriteResult } from "@/types/favorite";

interface UseFavoriteToggleOptions {
  /** The saved state, e.g. from server-rendered props; local state follows it when it changes. */
  isFavorite: boolean;
  /** Saves the new state (a server action). */
  save: (isFavorite: boolean) => Promise<FavoriteResult>;
  /** Called after a successful save, for client state that a refresh doesn't reach (the item drawer). */
  onSaved?: (isFavorite: boolean) => void;
}

const FAVORITE_MESSAGES = {
  on: "Added to favorites",
  off: "Removed from favorites",
  error: "Could not update this favorite. Please try again.",
};

/** Favorite toggle with an immediate local update; see `useOptimisticToggle`. */
export function useFavoriteToggle({ isFavorite, save, onSaved }: UseFavoriteToggleOptions) {
  const { value, pending, toggle } = useOptimisticToggle({
    value: isFavorite,
    save,
    messages: FAVORITE_MESSAGES,
    onSaved,
  });
  return { isFavorite: value, pending, toggle };
}
