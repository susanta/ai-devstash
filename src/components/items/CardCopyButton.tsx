"use client";

import { Copy } from "lucide-react";
import type { KeyboardEvent, MouseEvent } from "react";

import { Button } from "@/components/ui/button";
import { copyToClipboard } from "@/lib/clipboard";
import { cn } from "@/lib/utils";

interface CardCopyButtonProps {
  value: string;
  title: string;
  className?: string;
}

/**
 * Quick copy icon for item cards. Stops the click and Enter/Space so the card doesn't open the drawer.
 * With a mouse it shows on card hover or focus; on touch screens it's always visible.
 */
export function CardCopyButton({ value, title, className }: CardCopyButtonProps) {
  function handleClick(event: MouseEvent) {
    event.stopPropagation();
    void copyToClipboard(value);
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
