"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

/** What a toggle's server action returns; only success and the error message are read. */
export type ToggleSaveResult = { success: true } | { success: false; error: string };

export interface ToggleMessages {
  /** Success toast after turning it on, e.g. "Added to favorites". */
  on: string;
  /** Success toast after turning it off. */
  off: string;
  /** Error toast when the save throws instead of returning an error. */
  error: string;
}

interface UseOptimisticToggleOptions {
  /** The saved value, e.g. from server-rendered props; local state follows it when it changes. */
  value: boolean;
  /** Saves the new value (a server action). */
  save: (value: boolean) => Promise<ToggleSaveResult>;
  messages: ToggleMessages;
  /** Called after a successful save, for client state that a refresh doesn't reach (the item drawer). */
  onSaved?: (value: boolean) => void;
}

/**
 * Boolean toggle with an immediate local update (favorite, pin): saves, then toasts and refreshes
 * the page's server data on success, or switches back with an error toast on failure.
 */
export function useOptimisticToggle({ value, save, messages, onSaved }: UseOptimisticToggleOptions) {
  const router = useRouter();
  const [current, setCurrent] = useState(value);
  const [savedValue, setSavedValue] = useState(value);
  const [pending, setPending] = useState(false);

  // Follow the saved value when it changes from outside (refresh, another item in the drawer).
  if (value !== savedValue) {
    setSavedValue(value);
    setCurrent(value);
  }

  async function toggle() {
    if (pending) return;
    const next = !current;
    setCurrent(next);
    setPending(true);

    try {
      const result = await save(next);
      if (!result.success) {
        setCurrent(!next);
        toast.error(result.error);
        return;
      }
      toast.success(next ? messages.on : messages.off);
      onSaved?.(next);
      router.refresh();
    } catch {
      setCurrent(!next);
      toast.error(messages.error);
    } finally {
      setPending(false);
    }
  }

  return { value: current, pending, toggle };
}
