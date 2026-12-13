"use client";

import { useEffect } from "react";
import { toast } from "sonner";

interface RateLimitableState {
  error?: string;
  rateLimited?: boolean;
}

/** Shows rate limit errors from a server action as a toast (forms hide them inline). */
export function useRateLimitToast(state: RateLimitableState) {
  useEffect(() => {
    if (state.rateLimited && state.error) toast.error(state.error);
  }, [state]);
}

/** The error to show inline in the form: everything except rate limit errors. */
export function getInlineError(state: RateLimitableState): string | undefined {
  return state.rateLimited ? undefined : state.error;
}
