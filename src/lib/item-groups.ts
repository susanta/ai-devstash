import { getSystemTypeOrder } from "@/lib/constants/item-types";

export interface ItemTypeGroup<T> {
  typeName: string;
  items: T[];
}

/**
 * Splits items into one group per type, in the sidebar's system type order with custom
 * types after (by name). Each group keeps the items' original order; empty types are left out.
 */
export function groupItemsByType<T extends { typeName: string }>(items: T[]): ItemTypeGroup<T>[] {
  const itemsByType = new Map<string, T[]>();
  for (const item of items) {
    const group = itemsByType.get(item.typeName);
    if (group) group.push(item);
    else itemsByType.set(item.typeName, [item]);
  }

  return [...itemsByType]
    .map(([typeName, groupItems]) => ({ typeName, items: groupItems }))
    .sort(
      (a, b) =>
        getSystemTypeOrder(a.typeName) - getSystemTypeOrder(b.typeName) || a.typeName.localeCompare(b.typeName),
    );
}
