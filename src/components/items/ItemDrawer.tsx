"use client";

import { ItemDrawerActions } from "@/components/items/ItemDrawerActions";
import { ItemDrawerBody, ItemDrawerBodySkeleton } from "@/components/items/ItemDrawerBody";
import { ItemEditForm } from "@/components/items/ItemEditForm";
import { ItemTypeBadge } from "@/components/items/ItemTypeBadge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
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
              <ItemDrawerActions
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
