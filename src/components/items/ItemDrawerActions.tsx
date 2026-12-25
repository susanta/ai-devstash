"use client";

import { Copy, Pencil, Pin, Star, X } from "lucide-react";

import { setItemFavorite, toggleItemPin } from "@/actions/items";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { PinToggleButton } from "@/components/items/PinToggleButton";
import { FavoriteToggleButton } from "@/components/shared/FavoriteToggleButton";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SheetClose } from "@/components/ui/sheet";
import { copyToClipboard } from "@/lib/clipboard";
import type { ItemDetail } from "@/types/item";

/** What the Copy button copies: the text content, else the URL, else the file name. */
function getCopyText(item: ItemDetail): string | null {
  return item.content ?? item.url ?? item.fileName;
}

export interface ItemDrawerActionsProps {
  item: ItemDetail | null;
  onEdit: () => void;
  onDeleted: () => void;
  onFavoriteSaved: (itemId: string, isFavorite: boolean) => void;
  onPinSaved: (itemId: string, isPinned: boolean) => void;
}

/** The drawer header's actions: Favorite, Pin, Copy, Edit, Delete and Close (disabled while loading). */
export function ItemDrawerActions({ item, onEdit, onDeleted, onFavoriteSaved, onPinSaved }: ItemDrawerActionsProps) {
  const copyText = item && getCopyText(item);

  return (
    <div className="flex items-center gap-1">
      {item ? (
        <FavoriteToggleButton
          key={item.id}
          isFavorite={item.isFavorite}
          save={(isFavorite) => setItemFavorite(item.id, isFavorite)}
          onSaved={(isFavorite) => onFavoriteSaved(item.id, isFavorite)}
        />
      ) : (
        <Button variant="ghost" size="icon-sm" disabled aria-label="Favorite" aria-pressed={false}>
          <Star />
        </Button>
      )}
      {item ? (
        <PinToggleButton
          key={`pin-${item.id}`}
          isPinned={item.isPinned}
          save={(isPinned) => toggleItemPin(item.id, isPinned)}
          onSaved={(isPinned) => onPinSaved(item.id, isPinned)}
        />
      ) : (
        <Button variant="ghost" size="icon-sm" disabled aria-label="Pin" aria-pressed={false}>
          <Pin />
        </Button>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy"
        disabled={!copyText}
        onClick={() => copyText && copyToClipboard(copyText)}
      >
        <Copy />
      </Button>
      <Button variant="ghost" size="icon-sm" disabled={!item} aria-label="Edit" onClick={onEdit}>
        <Pencil />
      </Button>
      <DeleteItemDialog item={item} onDeleted={onDeleted} />
      <Separator orientation="vertical" className="mx-1 h-5" />
      <SheetClose render={<Button variant="ghost" size="icon-sm" aria-label="Close" />}>
        <X />
      </SheetClose>
    </div>
  );
}
