"use client";

import type { KeyboardEvent, ReactNode } from "react";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { cn } from "@/lib/utils";

interface ItemDrawerTriggerProps {
  itemId: string;
  className?: string;
  children: ReactNode;
}

/**
 * Makes a server-rendered item card open the item drawer. A div with role="button"
 * rather than a <button>, because cards contain block content (headings, <pre>).
 */
export function ItemDrawerTrigger({ itemId, className, children }: ItemDrawerTriggerProps) {
  const { openItem } = useItemDrawer();

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openItem(itemId);
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-haspopup="dialog"
      onClick={() => openItem(itemId)}
      onKeyDown={handleKeyDown}
      className={cn(
        "cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className
      )}
    >
      {children}
    </div>
  );
}
