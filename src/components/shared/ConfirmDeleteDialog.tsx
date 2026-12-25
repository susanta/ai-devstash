"use client";

import { useState, useTransition, type ReactElement, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ConfirmDeleteDialogProps {
  title: string;
  description: ReactNode;
  /** Label of the destructive button; "Deleting..." while pending. */
  confirmLabel?: string;
  /** Runs the delete; call `close` to close the dialog (e.g. on success). Errors are the caller's to show. */
  onConfirm: (close: () => void) => Promise<void>;
  /** Element the trigger renders as (e.g. a Button) and its content; omit for a dialog opened elsewhere. */
  triggerRender?: ReactElement;
  triggerChildren?: ReactNode;
  /** Controlled open state; uncontrolled when omitted. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Refuses to run, e.g. while the item isn't loaded. */
  disabled?: boolean;
}

/** Destructive confirmation dialog; it can't be closed while the delete is running. */
export function ConfirmDeleteDialog({
  title,
  description,
  confirmLabel = "Delete",
  onConfirm,
  triggerRender,
  triggerChildren,
  open: controlledOpen,
  onOpenChange,
  disabled = false,
}: ConfirmDeleteDialogProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const open = controlledOpen ?? uncontrolledOpen;

  function setOpen(next: boolean) {
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  }

  function handleConfirm() {
    if (disabled || isPending) return;
    startTransition(() => onConfirm(() => setOpen(false)));
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      {triggerRender && <AlertDialogTrigger render={triggerRender}>{triggerChildren}</AlertDialogTrigger>}
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleConfirm} disabled={isPending}>
            {isPending ? "Deleting..." : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
