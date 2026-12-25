"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { deleteCollection } from "@/actions/collections";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";

interface DeleteCollectionDialogProps {
  collection: { id: string; name: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where to go after deleting (the collection's own page leaves); stays and refreshes without one. */
  redirectTo?: string;
}

/** Confirmation before deleting a collection; its items are kept. */
export function DeleteCollectionDialog({ collection, open, onOpenChange, redirectTo }: DeleteCollectionDialogProps) {
  const router = useRouter();

  async function handleDelete(close: () => void) {
    const result = await deleteCollection(collection.id);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Collection deleted");
    close();
    if (redirectTo) router.replace(redirectTo);
    router.refresh();
  }

  return (
    <ConfirmDeleteDialog
      title="Delete this collection?"
      description={
        <>
          &ldquo;{collection.name}&rdquo; will be permanently deleted. Its items won&apos;t be deleted, they
          just won&apos;t be in this collection anymore. This can&apos;t be undone.
        </>
      }
      onConfirm={handleDelete}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}
