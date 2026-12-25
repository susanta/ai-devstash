import { z } from "zod";

export const NOT_SIGNED_IN_ERROR = "You need to be signed in to do that.";
export const INVALID_INPUT_ERROR = "Please fix the highlighted fields.";
export const SAVE_CHANGES_ERROR = "Could not save your changes. Please try again.";
export const FAVORITE_ERROR = "Could not update this favorite. Please try again.";

/** True for a non-empty string id (action arguments arrive untyped from the client). */
export function isNonEmptyId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

/** The failed result for input that didn't pass its Zod schema, with per-field messages. */
export function invalidInputResult<T>(error: z.ZodError<T>) {
  return {
    success: false as const,
    error: INVALID_INPUT_ERROR,
    fieldErrors: z.flattenError(error).fieldErrors,
  };
}
