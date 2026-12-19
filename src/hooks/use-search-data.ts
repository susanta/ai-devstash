"use client";

import { useCallback, useEffect, useState } from "react";

import { getSearchData } from "@/actions/search";
import type { SearchData } from "@/types/search";

interface SearchDataState {
  data: SearchData | null;
  error: string | null;
  isLoading: boolean;
}

const LOAD_ERROR = "Could not load search. Please try again.";

/**
 * Loads the command palette's search data once when the app shell mounts; `refresh` reloads it
 * in the background (the palette calls it on open) while the last data stays searchable.
 */
export function useSearchData(): SearchDataState & { refresh: () => void } {
  const [state, setState] = useState<SearchDataState>({ data: null, error: null, isLoading: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getSearchData()
      .then((result) => {
        if (!active) return;
        setState((current) =>
          result.success
            ? { data: result.data, error: null, isLoading: false }
            : { data: current.data, error: result.error, isLoading: false },
        );
      })
      .catch(() => {
        if (active) setState((current) => ({ data: current.data, error: LOAD_ERROR, isLoading: false }));
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const refresh = useCallback(() => {
    setState((current) => ({ ...current, isLoading: true }));
    setAttempt((current) => current + 1);
  }, []);

  return { ...state, refresh };
}
