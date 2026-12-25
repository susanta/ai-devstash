import { getSessionUserId } from "@/lib/auth/session";
import { NOT_SIGNED_IN_ERROR, isNonEmptyId } from "@/lib/actions/results";
import type { ActionResult } from "@/types/action-result";

export interface OwnedToggleOptions<K extends string> {
  id: unknown;
  value: unknown;
  /** Name of the flag echoed back in `data`, e.g. `isFavorite`. */
  field: K;
  /** Owner-scoped update; false when no row of this user's matched. */
  update: (userId: string, id: string, value: boolean) => Promise<boolean>;
  notFoundError: string;
  failError: string;
  logLabel: string;
}

/**
 * Sets a boolean flag on one of the signed-in user's records (favorite, pin). Takes the new
 * value rather than flipping it, so repeats are idempotent; `data` echoes `{ id, [field] }`.
 */
export async function runOwnedToggle<K extends string>(
  options: OwnedToggleOptions<K>,
): Promise<ActionResult<{ id: string } & Record<K, boolean>>> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  const { id, value } = options;
  if (!isNonEmptyId(id)) return { success: false, error: options.notFoundError };
  if (typeof value !== "boolean") return { success: false, error: options.failError };

  try {
    const updated = await options.update(userId, id, value);
    if (!updated) return { success: false, error: options.notFoundError };
    const data = { id, [options.field]: value } as { id: string } & Record<K, boolean>;
    return { success: true, data };
  } catch (error) {
    console.error(options.logLabel, error);
    return { success: false, error: options.failError };
  }
}
