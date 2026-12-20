"use client";

import { Pin } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useOptimisticToggle } from "@/hooks/use-optimistic-toggle";
import { cn } from "@/lib/utils";
import type { PinResult } from "@/types/pin";

interface PinToggleButtonProps {
  isPinned: boolean;
  save: (isPinned: boolean) => Promise<PinResult>;
  onSaved?: (isPinned: boolean) => void;
}

const PIN_MESSAGES = {
  on: "Item pinned",
  off: "Item unpinned",
  error: "Could not update this pin. Please try again.",
};

/**
 * Ghost pin icon button for the item drawer, built like `FavoriteToggleButton`: the label stays
 * "Pin", `aria-pressed` carries the state and the tooltip says what a click will do.
 */
export function PinToggleButton({ isPinned, save, onSaved }: PinToggleButtonProps) {
  const pin = useOptimisticToggle({ value: isPinned, save, messages: PIN_MESSAGES, onSaved });

  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Pin"
      aria-pressed={pin.value}
      aria-busy={pin.pending}
      title={pin.value ? "Unpin" : "Pin to top"}
      onClick={pin.toggle}
    >
      <Pin className={cn("transition-colors", pin.value && "fill-current")} />
    </Button>
  );
}
