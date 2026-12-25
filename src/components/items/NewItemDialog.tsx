"use client";

import { Plus } from "lucide-react";
import { useState, useTransition } from "react";

import { NewItemForm } from "@/components/items/NewItemForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { CreatableItemType } from "@/lib/constants/item-types";

interface NewItemDialogProps {
  /** Type selected when the dialog opens; the picker can still change it. */
  defaultType?: CreatableItemType;
  /** Trigger text; when omitted the trigger reads "New item" and hides its text on small screens. */
  triggerLabel?: string;
}

/** "New item" button (top bar, or a type-specific add button) and its create dialog. */
export function NewItemDialog({ defaultType = "snippet", triggerLabel }: NewItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      {/* Below `sm` the default trigger is icon-only, so it needs its own name. */}
      <DialogTrigger render={<Button size="lg" aria-label={triggerLabel ? undefined : "New item"} />}>
        <Plus />
        {triggerLabel ? <span>{triggerLabel}</span> : <span className="hidden sm:inline">New item</span>}
      </DialogTrigger>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          <DialogDescription>Save a snippet, prompt, command, note, link, file or image.</DialogDescription>
        </DialogHeader>
        <NewItemForm
          defaultType={defaultType}
          isPending={isPending}
          startTransition={startTransition}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
