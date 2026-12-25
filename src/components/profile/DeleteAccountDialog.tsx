"use client";

import { toast } from "sonner";

import { deleteAccount } from "@/actions/profile";
import { ConfirmDeleteDialog } from "@/components/shared/ConfirmDeleteDialog";
import { Button } from "@/components/ui/button";

export function DeleteAccountDialog() {
  async function handleDelete(close: () => void) {
    // On success the action signs out and redirects, so only errors come back.
    const result = await deleteAccount();
    if (!result.success) {
      toast.error(result.error);
      close();
    }
  }

  return (
    <ConfirmDeleteDialog
      title="Delete your account?"
      description="This permanently deletes your account and all of your items, collections and custom types. This can't be undone."
      confirmLabel="Delete account"
      onConfirm={handleDelete}
      triggerRender={<Button variant="destructive" />}
      triggerChildren="Delete account"
    />
  );
}
