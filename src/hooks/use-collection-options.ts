"use client";

import { useCallback, useEffect, useState } from "react";

import { getCollectionOptions } from "@/actions/collections";
import type { CollectionOption } from "@/lib/db/collections";

export type CollectionOptionsState =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "ready"; options: CollectionOption[] };

const LOAD_ERROR = "Could not load your collections.";

/** Loads the signed-in user's collections when mounted; `retry` loads them again. */
export function useCollectionOptions(): { state: CollectionOptionsState; retry: () => void } {
  const [state, setState] = useState<CollectionOptionsState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getCollectionOptions()
      .then((result) => {
        if (!active) return;
        setState(result.success ? { status: "ready", options: result.data } : { status: "error", error: result.error });
      })
      .catch(() => {
        if (active) setState({ status: "error", error: LOAD_ERROR });
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }, []);

  return { state, retry };
}
