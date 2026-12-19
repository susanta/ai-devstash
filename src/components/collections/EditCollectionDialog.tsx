"use client";

import { useTransition } from "react";

import { CollectionForm, type EditableCollection } from "@/components/collections/CollectionForm";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface EditCollectionDialogProps {
  collection: EditableCollection;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Edit collection dialog for the collection page header and the collection cards' menu. */
export function EditCollectionDialog({ collection, open, onOpenChange }: EditCollectionDialogProps) {
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit collection</DialogTitle>
          <DialogDescription>Change this collection&apos;s name and description.</DialogDescription>
        </DialogHeader>
        <CollectionForm
          collection={collection}
          isPending={isPending}
          startTransition={startTransition}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
