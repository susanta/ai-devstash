type ShortcutEvent = Pick<KeyboardEvent, "metaKey" | "ctrlKey" | "altKey"> & { key?: unknown };

/**
 * Cmd+K (Apple) or Ctrl+K (elsewhere), without Alt. Safe for keydown events with no `key`,
 * which browsers fire for autofill.
 */
export function isCommandPaletteShortcut(event: ShortcutEvent): boolean {
  if (typeof event.key !== "string" || event.key.toLowerCase() !== "k") return false;
  return (event.metaKey || event.ctrlKey) && !event.altKey;
}
