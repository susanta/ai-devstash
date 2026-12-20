/** Result of the item pin action; `data` echoes the saved state. */
export type PinResult =
  | { success: true; data: { id: string; isPinned: boolean } }
  | { success: false; error: string };
