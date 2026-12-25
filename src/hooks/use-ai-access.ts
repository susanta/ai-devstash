"use client";

import { useEffect, useState } from "react";

import { getAiAccess } from "@/actions/ai";

/**
 * Whether AI buttons should show for the signed-in user, loaded once on mount.
 * False until known (and on errors), so free users never see a button flash in.
 * Display only: the AI actions check access again on the server.
 */
export function useAiAccess(): boolean {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    let active = true;
    getAiAccess()
      .then((result) => {
        if (active) setAvailable(result.success && result.data.available);
      })
      .catch(() => {
        if (active) setAvailable(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return available;
}
