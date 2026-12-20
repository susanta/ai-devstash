/** Result of the item and collection favorite actions; `data` echoes the saved state. */
export type FavoriteResult =
  | { success: true; data: { id: string; isFavorite: boolean } }
  | { success: false; error: string };
