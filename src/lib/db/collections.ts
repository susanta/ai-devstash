import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import type { PageRange, Paginated } from "@/lib/pagination";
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

export interface SidebarCollections {
  favorites: CollectionSummary[];
  /** Most recently updated non-favorite collections */
  recents: CollectionSummary[];
}

const collectionSummarySelect = {
  id: true,
  name: true,
  description: true,
  isFavorite: true,
  _count: { select: { items: true } },
} satisfies Prisma.CollectionSelect;

type CollectionSummaryRow = Prisma.CollectionGetPayload<{
  select: typeof collectionSummarySelect;
}>;

interface CollectionTypeCount {
  collectionId: string;
  typeName: string;
  count: number;
}

/**
 * Item type names per collection, most-used first (ties by name), counted in the database
 * so the collections' items never have to be loaded.
 */
export async function getCollectionTypeNames(collectionIds: string[]): Promise<Map<string, string[]>> {
  const typeNamesById = new Map<string, string[]>();
  if (collectionIds.length === 0) return typeNamesById;

  const rows = await prisma.$queryRaw<CollectionTypeCount[]>`
    SELECT ic."collectionId", it."name" AS "typeName", COUNT(*)::int AS "count"
    FROM "item_collections" ic
    JOIN "items" i ON i."id" = ic."itemId"
    JOIN "item_types" it ON it."id" = i."itemTypeId"
    WHERE ic."collectionId" = ANY(${collectionIds})
    GROUP BY ic."collectionId", it."name"
    ORDER BY "count" DESC, it."name" ASC`;

  for (const { collectionId, typeName } of rows) {
    const typeNames = typeNamesById.get(collectionId) ?? [];
    typeNames.push(typeName);
    typeNamesById.set(collectionId, typeNames);
  }
  return typeNamesById;
}

function toCollectionSummary(
  { _count, ...collection }: CollectionSummaryRow,
  typeNamesById: Map<string, string[]>,
): CollectionSummary {
  const typeNames = typeNamesById.get(collection.id) ?? [];
  return {
    ...collection,
    itemCount: _count.items,
    typeNames,
    dominantType: typeNames[0] ?? null,
  };
}

async function toCollectionSummaries(rows: CollectionSummaryRow[]): Promise<CollectionSummary[]> {
  const typeNamesById = await getCollectionTypeNames(rows.map((row) => row.id));
  return rows.map((row) => toCollectionSummary(row, typeNamesById));
}

export const getRecentCollections = cache(
  async (userId: string, limit: number): Promise<CollectionSummary[]> => {
    const collections = await prisma.collection.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: limit,
      select: collectionSummarySelect,
    });
    return toCollectionSummaries(collections);
  },
);

export const getSidebarCollections = cache(
  async (
    userId: string,
    favoriteLimit: number,
    recentLimit: number,
  ): Promise<SidebarCollections> => {
    const [favorites, recents] = await Promise.all([
      prisma.collection.findMany({
        where: { userId, isFavorite: true },
        orderBy: { name: "asc" },
        take: favoriteLimit,
        select: collectionSummarySelect,
      }),
      prisma.collection.findMany({
        where: { userId, isFavorite: false },
        orderBy: { updatedAt: "desc" },
        take: recentLimit,
        select: collectionSummarySelect,
      }),
    ]);
    const summaries = await toCollectionSummaries([...favorites, ...recents]);
    return {
      favorites: summaries.slice(0, favorites.length),
      recents: summaries.slice(favorites.length),
    };
  },
);

// Favorites first, then by name; id breaks ties so pages never shift between requests.
const favoritesThenName: Prisma.CollectionOrderByWithRelationInput[] = [
  { isFavorite: "desc" },
  { name: "asc" },
  { id: "asc" },
];

/** All of the user's collections, favorites first, then by name (the command palette searches them all). */
export const getCollections = cache(async (userId: string): Promise<CollectionSummary[]> => {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: favoritesThenName,
    select: collectionSummarySelect,
  });
  return toCollectionSummaries(collections);
});

/** One page of the user's collections for /collections, favorites first, then by name. */
export const getCollectionsPage = cache(
  async (userId: string, { skip, take }: PageRange): Promise<Paginated<CollectionSummary>> => {
    const [collections, totalCount] = await Promise.all([
      prisma.collection.findMany({
        where: { userId },
        orderBy: favoritesThenName,
        skip,
        take,
        select: collectionSummarySelect,
      }),
      prisma.collection.count({ where: { userId } }),
    ]);
    return { rows: await toCollectionSummaries(collections), totalCount };
  },
);

export interface FavoriteCollection extends CollectionSummary {
  /** Last edited, for the Date sort on /favorites */
  updatedAt: Date;
}

/** All of the user's favorite collections for /favorites, by name. */
export const getFavoriteCollections = cache(async (userId: string): Promise<FavoriteCollection[]> => {
  const collections = await prisma.collection.findMany({
    where: { userId, isFavorite: true },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { ...collectionSummarySelect, updatedAt: true },
  });
  const summaries = await toCollectionSummaries(collections);
  return summaries.map((summary, i) => ({ ...summary, updatedAt: collections[i].updatedAt }));
});

export interface CollectionDetail {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
}

/** One of the user's collections for its page; null if missing or not theirs. */
export const getCollectionDetail = cache(
  async (userId: string, collectionId: string): Promise<CollectionDetail | null> => {
    return prisma.collection.findFirst({
      where: { id: collectionId, userId },
      select: { id: true, name: true, description: true, isFavorite: true },
    });
  },
);

export interface CollectionCreate {
  name: string;
  description: string | null;
}

/** Creates an empty collection for the user and returns its summary. */
export async function createCollection(userId: string, data: CollectionCreate): Promise<CollectionSummary> {
  const collection = await prisma.collection.create({
    data: { ...data, userId },
    select: { id: true, name: true, description: true, isFavorite: true },
  });
  return { ...collection, itemCount: 0, typeNames: [], dominantType: null };
}

export type CollectionUpdate = CollectionCreate;

/** Updates one of the user's collections; false if it's missing or not theirs. */
export async function updateCollection(
  userId: string,
  collectionId: string,
  data: CollectionUpdate,
): Promise<boolean> {
  const { count } = await prisma.collection.updateMany({ where: { id: collectionId, userId }, data });
  return count > 0;
}

/** Sets one of the user's collections as a favorite or not; false if it's missing or not theirs. */
export async function setCollectionFavorite(
  userId: string,
  collectionId: string,
  isFavorite: boolean,
): Promise<boolean> {
  const { count } = await prisma.collection.updateMany({
    where: { id: collectionId, userId },
    data: { isFavorite },
  });
  return count > 0;
}

/**
 * Deletes one of the user's collections; false if it's missing or not theirs.
 * Only its item links go with it (cascade on `item_collections`); the items stay.
 */
export async function deleteCollection(userId: string, collectionId: string): Promise<boolean> {
  const { count } = await prisma.collection.deleteMany({ where: { id: collectionId, userId } });
  return count > 0;
}

export interface CollectionOption {
  id: string;
  name: string;
}

/** All of the user's collections by name, for the item forms' collections picker. */
export async function getCollectionOptions(userId: string): Promise<CollectionOption[]> {
  return prisma.collection.findMany({
    where: { userId },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    select: { id: true, name: true },
  });
}

/** Whether every id is one of the user's collections (true for an empty list). */
export async function areCollectionsOwnedBy(userId: string, collectionIds: string[]): Promise<boolean> {
  if (collectionIds.length === 0) return true;
  const count = await prisma.collection.count({ where: { userId, id: { in: collectionIds } } });
  return count === collectionIds.length;
}

export const getCollectionStats = cache(async (userId: string): Promise<CollectionStats> => {
  const [totalCollections, favoriteCollections] = await Promise.all([
    prisma.collection.count({ where: { userId } }),
    prisma.collection.count({ where: { userId, isFavorite: true } }),
  ]);
  return { totalCollections, favoriteCollections };
});
