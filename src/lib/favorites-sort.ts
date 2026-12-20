export const FAVORITES_SORTS = ["type", "name", "date"] as const;

export type FavoritesSort = (typeof FAVORITES_SORTS)[number];

/** Type keeps the grouped view, so the page looks the same until another sort is picked. */
export const DEFAULT_FAVORITES_SORT: FavoritesSort = "type";

export const FAVORITES_SORT_LABELS: Record<FavoritesSort, string> = {
  type: "Type",
  name: "Name",
  date: "Date",
};

export const FAVORITES_SORT_PARAM = "sort";

/** Reads `?sort=`; missing, repeated-but-invalid or unknown values fall back to the default. */
export function parseFavoritesSort(value: string | string[] | null | undefined): FavoritesSort {
  const first = Array.isArray(value) ? value[0] : value;
  return FAVORITES_SORTS.find((sort) => sort === first) ?? DEFAULT_FAVORITES_SORT;
}

/** URL for a sort choice; the default sort is the plain path. */
export function getFavoritesSortHref(pathname: string, sort: FavoritesSort): string {
  if (sort === DEFAULT_FAVORITES_SORT) return pathname;
  return `${pathname}?${new URLSearchParams({ [FAVORITES_SORT_PARAM]: sort })}`;
}

interface Sortable {
  id: string;
  /** Last edited; the date item cards show */
  updatedAt: Date;
}

const nameCollator = new Intl.Collator(undefined, { sensitivity: "base", numeric: true });

// The id breaks ties so equal names or dates always come out in the same order.
function byId(a: Sortable, b: Sortable): number {
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** A–Z, ignoring case and accents, numbers in natural order ("Item 2" before "Item 10"). */
export function sortByName<T extends Sortable>(rows: readonly T[], getName: (row: T) => string): T[] {
  return [...rows].sort((a, b) => nameCollator.compare(getName(a), getName(b)) || byId(a, b));
}

/** Most recently edited first. */
export function sortByNewest<T extends Sortable>(rows: readonly T[]): T[] {
  return [...rows].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || byId(a, b));
}

/**
 * Favorite items in the chosen order. Type returns them as loaded (pinned first, then newest),
 * the order each type group keeps.
 */
export function sortFavoriteItems<T extends Sortable & { title: string }>(
  items: readonly T[],
  sort: FavoritesSort,
): T[] {
  if (sort === "name") return sortByName(items, (item) => item.title);
  if (sort === "date") return sortByNewest(items);
  return [...items];
}

/** Favorite collections in the chosen order; collections have no type, so Type sorts by name. */
export function sortFavoriteCollections<T extends Sortable & { name: string }>(
  collections: readonly T[],
  sort: FavoritesSort,
): T[] {
  if (sort === "date") return sortByNewest(collections);
  return sortByName(collections, (collection) => collection.name);
}
