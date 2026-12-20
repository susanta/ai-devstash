"use client";

import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { cn } from "@/lib/utils";
import type { FavoriteResult } from "@/types/favorite";

interface FavoriteToggleButtonProps {
  isFavorite: boolean;
  save: (isFavorite: boolean) => Promise<FavoriteResult>;
  onSaved?: (isFavorite: boolean) => void;
}

/**
 * Ghost star icon button that toggles a favorite. A toggle button: the label stays "Favorite"
 * and `aria-pressed` carries the state; the tooltip says what a click will do.
 */
export function FavoriteToggleButton({ isFavorite, save, onSaved }: FavoriteToggleButtonProps) {
  const favorite = useFavoriteToggle({ isFavorite, save, onSaved });

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Favorite"
      aria-pressed={favorite.isFavorite}
      aria-busy={favorite.pending}
      title={favorite.isFavorite ? "Remove from favorites" : "Add to favorites"}
      onClick={favorite.toggle}
    >
      <Star className={cn("transition-colors", favorite.isFavorite && "fill-note text-note")} />
    </Button>
  );
}
