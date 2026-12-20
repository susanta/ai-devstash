"use client";

import { FolderPlus } from "lucide-react";
import { useState, useTransition } from "react";

import { CollectionForm } from "@/components/collections/CollectionForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface NewCollectionDialogProps {
  /** Classes for the trigger button. */
  triggerClassName?: string;
  /** Hide the trigger text below `md` (top bar), leaving an icon button with an accessible name. */
  compact?: boolean;
}

/** "New collection" button (top bar, /collections header) and its create dialog. */
export function NewCollectionDialog({ triggerClassName, compact = false }: NewCollectionDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="lg"
            className={triggerClassName}
            aria-label={compact ? "New collection" : undefined}
          />
        }
      >
        <FolderPlus />
        {compact ? <span className="hidden md:inline">New collection</span> : "New collection"}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>Group related snippets, prompts, notes and more.</DialogDescription>
        </DialogHeader>
        <CollectionForm isPending={isPending} startTransition={startTransition} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
