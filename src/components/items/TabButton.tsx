"use client";

import { cn } from "@/lib/utils";

interface TabButtonProps {
  id: string;
  panelId: string;
  selected: boolean;
  onSelect?: () => void;
  children: string;
}

/** Tab for the dark editor headers (Markdown Write/Preview, code Code/Explain). */
export function TabButton({ id, panelId, selected, onSelect, children }: TabButtonProps) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-selected={selected}
      aria-controls={panelId}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      className={cn(
        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
        selected ? "bg-white/10 text-neutral-100" : "text-neutral-400 hover:text-neutral-100",
      )}
    >
      {children}
    </button>
  );
}
