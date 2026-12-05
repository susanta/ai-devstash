import {
  collections,
  itemTypes,
  items,
  type MockCollection,
  type MockItem,
  type MockItemType,
} from "@/lib/mock-data";

export interface DashboardStats {
  totalItems: number;
  totalCollections: number;
  favoriteItems: number;
  favoriteCollections: number;
}

interface RecentCollectionsOptions {
  limit: number;
  excludeFavorites?: boolean;
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function getLastActivity(collectionId: string): number {
  return items
    .filter((item) => item.collectionIds.includes(collectionId))
    .reduce((latest, item) => Math.max(latest, Date.parse(item.updatedAt)), 0);
}

function byUpdatedAtDesc(a: MockItem, b: MockItem): number {
  return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
}

export function getRecentCollections({
  limit,
  excludeFavorites = false,
}: RecentCollectionsOptions): MockCollection[] {
  return collections
    .filter((collection) => !excludeFavorites || !collection.isFavorite)
    .sort((a, b) => getLastActivity(b.id) - getLastActivity(a.id))
    .slice(0, limit);
}

export function getFavoriteCollections(): MockCollection[] {
  return collections.filter((collection) => collection.isFavorite);
}

export function getPinnedItems(): MockItem[] {
  return items.filter((item) => item.isPinned).sort(byUpdatedAtDesc);
}

export function getRecentItems(limit: number): MockItem[] {
  return [...items].sort(byUpdatedAtDesc).slice(0, limit);
}

export function getDashboardStats(): DashboardStats {
  return {
    totalItems: itemTypes.reduce((sum, type) => sum + type.itemCount, 0),
    totalCollections: collections.length,
    favoriteItems: items.filter((item) => item.isFavorite).length,
    favoriteCollections: getFavoriteCollections().length,
  };
}

export function getItemTypeById(id: string): MockItemType | undefined {
  return itemTypes.find((type) => type.id === id);
}

export function formatShortDate(iso: string): string {
  return DATE_FORMAT.format(new Date(iso));
}
