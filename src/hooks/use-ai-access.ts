"use client";

import { useEffect, useState } from "react";

import { getAiAccess } from "@/actions/ai";

export type AiAccessState = "loading" | "available" | "unavailable";

/**
 * Whether the signed-in user may use AI features, loaded once on mount: "loading" until
 * known, then "available" or "unavailable" (also on errors). Display only: the AI actions
 * check access again on the server.
 */
export function useAiAccessState(): AiAccessState {
  const [state, setState] = useState<AiAccessState>("loading");

  useEffect(() => {
    let active = true;
    getAiAccess()
      .then((result) => {
        if (active) setState(result.success && result.data.available ? "available" : "unavailable");
      })
      .catch(() => {
        if (active) setState("unavailable");
      });
    return () => {
      active = false;
    };
  }, []);

  return state;
}

/** True once AI access is confirmed, so free users never see an AI button flash in. */
export function useAiAccess(): boolean {
  return useAiAccessState() === "available";
}
