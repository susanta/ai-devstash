"use client";

import { Copy, Pencil, Pin, Star, X } from "lucide-react";

import { setItemFavorite, toggleItemPin } from "@/actions/items";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { ItemDrawerBody, ItemDrawerBodySkeleton } from "@/components/items/ItemDrawerBody";
import { ItemEditForm } from "@/components/items/ItemEditForm";
import { ItemTypeBadge } from "@/components/items/ItemTypeBadge";
import { PinToggleButton } from "@/components/items/PinToggleButton";
import { FavoriteToggleButton } from "@/components/shared/FavoriteToggleButton";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { copyToClipboard } from "@/lib/clipboard";
import type { ItemDetail } from "@/types/item";

export type ItemDrawerState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; item: ItemDetail };

interface ItemDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: ItemDrawerState;
  onRetry: () => void;
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onSaved: (item: ItemDetail) => void;
  onDeleted: () => void;
  onFavoriteSaved: (itemId: string, isFavorite: boolean) => void;
  onPinSaved: (itemId: string, isPinned: boolean) => void;
}

/** What the Copy button copies: the text content, else the URL, else the file name. */
function getCopyText(item: ItemDetail): string | null {
  return item.content ?? item.url ?? item.fileName;
}

interface ItemActionsProps {
  item: ItemDetail | null;
  onEdit: () => void;
  onDeleted: () => void;
  onFavoriteSaved: (itemId: string, isFavorite: boolean) => void;
  onPinSaved: (itemId: string, isPinned: boolean) => void;
}

function ItemActions({ item, onEdit, onDeleted, onFavoriteSaved, onPinSaved }: ItemActionsProps) {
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

function ItemDrawerError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 p-6">
      <SheetTitle>Something went wrong</SheetTitle>
      <p className="text-muted-foreground">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function ItemDrawer({
  open,
  onOpenChange,
  state,
  onRetry,
  editing,
  onEdit,
  onCancelEdit,
  onSaved,
  onDeleted,
  onFavoriteSaved,
  onPinSaved,
}: ItemDrawerProps) {
  const item = state.status === "ready" ? state.item : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        {item && editing ? (
          <ItemEditForm key={item.id} item={item} onCancel={onCancelEdit} onSaved={onSaved} />
        ) : (
          <>
            <div className="flex items-center justify-between gap-3 border-b px-6 py-3">
              {item ? <ItemTypeBadge typeName={item.typeName} /> : <Skeleton className="h-6 w-20" />}
              <ItemActions
                item={item}
                onEdit={onEdit}
                onDeleted={onDeleted}
                onFavoriteSaved={onFavoriteSaved}
                onPinSaved={onPinSaved}
              />
            </div>
            <div className="flex-1 overflow-y-auto">
              {state.status === "loading" && <ItemDrawerBodySkeleton />}
              {state.status === "error" && <ItemDrawerError message={state.message} onRetry={onRetry} />}
              {state.status === "ready" && <ItemDrawerBody item={state.item} onContentSaved={onSaved} />}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
