"use client";

import { Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { copyToClipboard } from "@/lib/clipboard";

/** Icon copy button for the code and markdown editor headers. */
export function EditorCopyButton({ value, label }: { value: string; label: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      className="text-neutral-400 hover:text-neutral-100"
      onClick={() => copyToClipboard(value)}
      aria-label={label}
    >
      <Copy />
    </Button>
  );
}
