/** The failure half of every server action result. */
export type ActionFailure = { success: false; error: string };

/** The `{ success, data, error }` result returned by server actions. */
export type ActionResult<T> = { success: true; data: T } | ActionFailure;

/** Per-field validation messages for a form's input type. */
export type FieldErrors<T> = Partial<Record<keyof T, string[]>>;

/** An action result whose failures may carry per-field validation messages. */
export type FormActionResult<T, F> = { success: true; data: T } | (ActionFailure & { fieldErrors?: F });
