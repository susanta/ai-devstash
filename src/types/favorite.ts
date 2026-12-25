import type { ActionResult } from "@/types/action-result";

/** Result of the item and collection favorite actions; `data` echoes the saved state. */
export type FavoriteResult = ActionResult<{ id: string; isFavorite: boolean }>;
