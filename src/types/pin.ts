import type { ActionResult } from "@/types/action-result";

/** Result of the item pin action; `data` echoes the saved state. */
export type PinResult = ActionResult<{ id: string; isPinned: boolean }>;
