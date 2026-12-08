import { cache } from "react";
import { prisma } from "@/lib/prisma";

export interface CollectionSummary {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
  itemCount: number;
  /** Item type names in the collection, most-used first */
  typeNames: string[];
  /** Most-used item type, used for the card border color */
  dominantType: string | null;
}

export interface CollectionStats {
  totalCollections: number;
  favoriteCollections: number;
}

function rankTypesByUsage(typeNames: string[]): string[] {
  const counts = new Map<string, number>();
  for (const name of typeNames) {
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort(([nameA, countA], [nameB, countB]) => countB - countA || nameA.localeCompare(nameB))
    .map(([name]) => name);
}

export const getRecentCollections = cache(
  async (userId: string, limit: number): Promise<CollectionSummary[]> => {
    const collections = await prisma.collection.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: limit,
      select: {
        id: true,
        name: true,
        description: true,
        isFavorite: true,
        items: { select: { item: { select: { itemType: { select: { name: true } } } } } },
      },
    });

    return collections.map(({ items, ...collection }) => {
      const typeNames = rankTypesByUsage(items.map(({ item }) => item.itemType.name));
      return {
        ...collection,
        itemCount: items.length,
        typeNames,
        dominantType: typeNames[0] ?? null,
      };
    });
  },
);

export const getCollectionStats = cache(async (userId: string): Promise<CollectionStats> => {
  const [totalCollections, favoriteCollections] = await Promise.all([
    prisma.collection.count({ where: { userId } }),
    prisma.collection.count({ where: { userId, isFavorite: true } }),
  ]);
  return { totalCollections, favoriteCollections };
});
