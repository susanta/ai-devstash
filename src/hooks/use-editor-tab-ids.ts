"use client";

import { useId } from "react";

/** Ids that link editor header tabs to their panels; `panelId()` without a view is the shared panel. */
export function useEditorTabIds() {
  const baseId = useId();
  return {
    tabId: (view: string) => `${baseId}-${view}-tab`,
    panelId: (view = "content") => `${baseId}-${view}-panel`,
  };
}
