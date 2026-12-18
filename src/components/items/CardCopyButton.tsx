"use client";

import { Copy } from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";

import { getItemCopyText } from "@/actions/items";
import { Button } from "@/components/ui/button";
import { CopySourceError, copyLoadedTextToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";

interface CardCopyButtonProps {
  itemId: string;
  title: string;
  className?: string;
}

/** Fetches the item's full text or URL only when copied, so cards never carry full content. */
async function loadCopyText(itemId: string): Promise<string> {
  const result = await getItemCopyText(itemId);
  if (!result.success) throw new CopySourceError(result.error);
  return result.data.text;
}

/**
 * Quick copy icon for item cards. Stops the click and Enter/Space so the card doesn't open the drawer.
 * With a mouse it shows on card hover or focus; on touch screens it's always visible.
 */
export function CardCopyButton({ itemId, title, className }: CardCopyButtonProps) {
  function handleClick(event: MouseEvent) {
    event.stopPropagation();
    void copyLoadedTextToClipboard(() => loadCopyText(itemId));
  }

  function handleKeyDown(event: KeyboardEvent) {
    event.stopPropagation();
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      aria-label={`Copy ${title}`}
      title="Copy"
      className={cn(
        "shrink-0 text-muted-foreground transition-opacity hover:text-foreground focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover/card:opacity-100 pointer-fine:group-focus-within/card:opacity-100",
        className
      )}
    >
      <Copy />
    </Button>
  );
}
