import { collections, items, type MockCollection } from "@/lib/mock-data";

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

export function formatShortDate(date: Date | string): string {
  return DATE_FORMAT.format(new Date(date));
}
