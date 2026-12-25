"use client";

import { useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/types/action-result";

/**
 * Runs an AI server action in a transition: a failed result shows its error as a toast, a thrown
 * error shows `errorMessage`, and a successful result goes to `onSuccess`.
 */
export function useAiRequest(errorMessage: string) {
  const [isPending, startTransition] = useTransition();

  function run<T>(request: () => Promise<ActionResult<T>>, onSuccess: (data: T) => void) {
    startTransition(async () => {
      try {
        const result = await request();
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        onSuccess(result.data);
      } catch {
        toast.error(errorMessage);
      }
    });
  }

  return { isPending, run };
}
