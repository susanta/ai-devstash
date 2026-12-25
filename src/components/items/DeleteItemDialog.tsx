"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { deleteItem } from "@/actions/items";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { Button } from "@/components/ui/button";
import type { ItemDetail } from "@/types/item";

interface DeleteItemDialogProps {
  item: ItemDetail | null;
  onDeleted: () => void;
}

/** The drawer's Delete button and its confirmation dialog. */
export function DeleteItemDialog({ item, onDeleted }: DeleteItemDialogProps) {
  const router = useRouter();

  async function handleDelete(close: () => void) {
    if (!item) return;
    const result = await deleteItem(item.id);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Item deleted");
    close();
    onDeleted();
    router.refresh();
  }

  return (
    <ConfirmDeleteDialog
      title="Delete this item?"
      description={
        <>
          &ldquo;{item?.title}&rdquo; will be permanently deleted and removed from its collections. This
          can&apos;t be undone.
        </>
      }
      onConfirm={handleDelete}
      disabled={!item}
      triggerRender={<Button variant="ghost" size="icon-sm" disabled={!item} aria-label="Delete" />}
      triggerChildren={<Trash2 />}
    />
  );
}
