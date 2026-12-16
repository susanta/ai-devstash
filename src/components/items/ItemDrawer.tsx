"use client";

import { Copy, Pencil, Pin, Star, Trash2, X } from "lucide-react";

import { ItemDrawerBody, ItemDrawerBodySkeleton } from "@/components/items/ItemDrawerBody";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ITEM_TYPE_BG_COLORS, ITEM_TYPE_ICONS, ITEM_TYPE_TEXT_COLORS } from "@/lib/constants/item-types";
import { copyToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";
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
}

/** What the Copy button copies: the text content, else the URL, else the file name. */
function getCopyText(item: ItemDetail): string | null {
  return item.content ?? item.url ?? item.fileName;
}

function TypeBadge({ typeName }: { typeName: string }) {
  const Icon = ITEM_TYPE_ICONS[typeName];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium capitalize",
        ITEM_TYPE_BG_COLORS[typeName] ?? "bg-muted",
        ITEM_TYPE_TEXT_COLORS[typeName]
      )}
    >
      {Icon && <Icon className="size-3.5" />}
      {typeName}
    </span>
  );
}

// Favorite, Pin, Edit and Delete are display-only until item editing lands.
function ItemActions({ item }: { item: ItemDetail | null }) {
  const copyText = item && getCopyText(item);

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon-sm" disabled aria-label="Favorite" aria-pressed={item?.isFavorite ?? false}>
        <Star className={cn(item?.isFavorite && "fill-note text-note")} />
      </Button>
      <Button variant="ghost" size="icon-sm" disabled aria-label="Pin" aria-pressed={item?.isPinned ?? false}>
        <Pin className={cn(item?.isPinned && "fill-current")} />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Copy"
        disabled={!copyText}
        onClick={() => copyText && copyToClipboard(copyText)}
      >
        <Copy />
      </Button>
      <Button variant="ghost" size="icon-sm" disabled aria-label="Edit">
        <Pencil />
      </Button>
      <Button variant="ghost" size="icon-sm" disabled aria-label="Delete">
        <Trash2 />
      </Button>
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

export function ItemDrawer({ open, onOpenChange, state, onRetry }: ItemDrawerProps) {
  const item = state.status === "ready" ? state.item : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        <div className="flex items-center justify-between gap-3 border-b px-6 py-3">
          {item ? <TypeBadge typeName={item.typeName} /> : <Skeleton className="h-6 w-20" />}
          <ItemActions item={item} />
        </div>
        <div className="flex-1 overflow-y-auto">
          {state.status === "loading" && <ItemDrawerBodySkeleton />}
          {state.status === "error" && <ItemDrawerError message={state.message} onRetry={onRetry} />}
          {state.status === "ready" && <ItemDrawerBody item={state.item} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
