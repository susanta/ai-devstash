"use client";

import { FolderPlus } from "lucide-react";
import { useState, useTransition } from "react";

import { NewCollectionForm } from "@/components/collections/NewCollectionForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** Top bar "New collection" button and its create dialog. */
export function NewCollectionDialog() {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      <DialogTrigger render={<Button variant="outline" size="lg" className="hidden md:inline-flex" />}>
        <FolderPlus />
        New collection
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New collection</DialogTitle>
          <DialogDescription>Group related snippets, prompts, notes and more.</DialogDescription>
        </DialogHeader>
        <NewCollectionForm
          isPending={isPending}
          startTransition={startTransition}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
