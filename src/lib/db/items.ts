import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import {
  getItemTypeFields,
  getItemTypeNameFromSlug,
  getSystemTypeOrder,
} from "@/lib/constants/item-types";
import type { PageRange, Paginated } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import type { ItemDetail, UploadedFile } from "@/types/item";
import type { SearchItem } from "@/types/search";

export interface ItemStats {
  totalItems: number;
  favoriteItems: number;
}

export interface DashboardItem {
  id: string;
  title: string;
  description: string | null;
  /** Start of the text content, URL or file name — whatever best previews the item */
  preview: string | null;
  /** Whether quick copy has text or a URL to copy (false for file and image items) */
  canCopy: boolean;
  /** Original name and size in bytes of an uploaded file (file and image items) */
  fileName: string | null;
  fileSize: number | null;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: Date;
  updatedAt: Date;
  typeName: string;
  tags: string[];
}

/** Cards clip the preview to a few lines, so only this much content is ever read for lists. */
export const PREVIEW_MAX_CHARS = 500;

// Full `content` (up to 100,000 characters) is left out: previews come from getContentPreviews.
const dashboardItemSelect = {
  id: true,
  title: true,
  description: true,
  url: true,
  fileName: true,
  fileSize: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  updatedAt: true,
  itemType: { select: { name: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} satisfies Prisma.ItemSelect;

// Newest first; id breaks ties so items saved in the same instant keep a stable order.
const newestFirst: Prisma.ItemOrderByWithRelationInput[] = [
  { updatedAt: "desc" },
  { id: "desc" },
];

type DashboardItemRow = Prisma.ItemGetPayload<{ select: typeof dashboardItemSelect }>;

/**
 * The first `maxChars` characters of each item's text content, cut in the database
 * so full content never loads for lists. Items without content are left out of the map.
 */
export async function getContentPreviews(
  itemIds: string[],
  maxChars = PREVIEW_MAX_CHARS,
): Promise<Map<string, string>> {
  if (itemIds.length === 0) return new Map();

  const rows = await prisma.$queryRaw<{ id: string; preview: string }[]>`
    SELECT "id", LEFT("content", ${maxChars}::int) AS "preview"
    FROM "items"
    WHERE "id" = ANY(${itemIds}) AND "content" IS NOT NULL`;
  return new Map(rows.map((row) => [row.id, row.preview]));
}

function toDashboardItem(
  { url, itemType, tags, ...item }: DashboardItemRow,
  previews: Map<string, string>,
): DashboardItem {
  const content = previews.get(item.id) ?? null;
  return {
    ...item,
    preview: content ?? url ?? item.fileName,
    canCopy: Boolean(content ?? url),
    typeName: itemType.name,
    tags: tags.map((tag) => tag.name),
  };
}

async function toDashboardItems(rows: DashboardItemRow[]): Promise<DashboardItem[]> {
  const previews = await getContentPreviews(rows.map((row) => row.id));
  return rows.map((row) => toDashboardItem(row, previews));
}

/** The command palette shows a single line per item, so search previews are kept short. */
export const SEARCH_PREVIEW_MAX_CHARS = 120;

/**
 * All of the user's items for the command palette, newest first: just enough to find and
 * show each one (title, type, a short preview of its content, URL or file name).
 */
export async function getSearchItems(userId: string): Promise<SearchItem[]> {
  const rows = await prisma.item.findMany({
    where: { userId },
    orderBy: newestFirst,
    select: { id: true, title: true, url: true, fileName: true, itemType: { select: { name: true } } },
  });
  const previews = await getContentPreviews(
    rows.map((row) => row.id),
    SEARCH_PREVIEW_MAX_CHARS,
  );
  return rows.map(({ id, title, url, fileName, itemType }) => ({
    id,
    title,
    typeName: itemType.name,
    preview: previews.get(id) ?? url ?? fileName,
  }));
}

export const getItemStats = cache(async (userId: string): Promise<ItemStats> => {
  const [totalItems, favoriteItems] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);
  return { totalItems, favoriteItems };
});

export interface SidebarItemType {
  id: string;
  name: string;
  itemCount: number;
}

/** System item types plus the user's custom types, with the user's item count for each. */
export const getSidebarItemTypes = cache(async (userId: string): Promise<SidebarItemType[]> => {
  const [types, counts] = await Promise.all([
    prisma.itemType.findMany({
      where: { OR: [{ isSystem: true }, { userId }] },
      select: { id: true, name: true, isSystem: true },
    }),
    prisma.item.groupBy({
      by: ["itemTypeId"],
      where: { userId },
      _count: { _all: true },
    }),
  ]);

  const countByTypeId = new Map(counts.map((row) => [row.itemTypeId, row._count._all]));
  return types
    .sort(
      (a, b) =>
        Number(b.isSystem) - Number(a.isSystem) ||
        getSystemTypeOrder(a.name) - getSystemTypeOrder(b.name) ||
        a.name.localeCompare(b.name),
    )
    .map(({ id, name }) => ({ id, name, itemCount: countByTypeId.get(id) ?? 0 }));
});

export const getPinnedItems = cache(
  async (userId: string, limit: number): Promise<DashboardItem[]> => {
    const items = await prisma.item.findMany({
      where: { userId, isPinned: true },
      orderBy: newestFirst,
      take: limit,
      select: dashboardItemSelect,
    });
    return toDashboardItems(items);
  },
);

export interface ItemTypeSummary {
  id: string;
  name: string;
}

/** A system type or one of the user's own types, looked up by its URL slug ("snippets"). */
export const getItemTypeBySlug = cache(
  async (userId: string, slug: string): Promise<ItemTypeSummary | null> => {
    const name = getItemTypeNameFromSlug(slug);
    if (!name) return null;

    return prisma.itemType.findFirst({
      where: { name, OR: [{ isSystem: true }, { userId }] },
      select: { id: true, name: true },
    });
  },
);

/** One page of the items matching `where`, pinned first, then newest first, with the total count. */
async function getItemsPage(
  where: Prisma.ItemWhereInput,
  { skip, take }: PageRange,
): Promise<Paginated<DashboardItem>> {
  const [items, totalCount] = await Promise.all([
    prisma.item.findMany({
      where,
      orderBy: [{ isPinned: "desc" }, ...newestFirst],
      skip,
      take,
      select: dashboardItemSelect,
    }),
    prisma.item.count({ where }),
  ]);
  return { rows: await toDashboardItems(items), totalCount };
}

/** One page of the user's items of one type, pinned first, then newest first. */
export const getItemsByType = cache(
  async (userId: string, itemTypeId: string, range: PageRange): Promise<Paginated<DashboardItem>> =>
    getItemsPage({ userId, itemTypeId }, range),
);

/** One page of the user's items in one of their collections, pinned first, then newest first. */
export const getItemsByCollection = cache(
  async (userId: string, collectionId: string, range: PageRange): Promise<Paginated<DashboardItem>> =>
    getItemsPage({ userId, collections: { some: { collectionId } } }, range),
);

/** Upper bound on favorite items loaded at once; /favorites sorts them in the browser. */
export const FAVORITE_ITEMS_LIMIT = 500;

/**
 * The user's favorite items for /favorites, pinned first, then newest first. Not paged: the page
 * sorts them in the browser, so it needs all of them (favorites are a hand-picked subset).
 */
export const getFavoriteItems = cache(async (userId: string): Promise<DashboardItem[]> => {
  const items = await prisma.item.findMany({
    where: { userId, isFavorite: true },
    orderBy: [{ isPinned: "desc" }, ...newestFirst],
    take: FAVORITE_ITEMS_LIMIT,
    select: dashboardItemSelect,
  });
  return toDashboardItems(items);
});

const itemDetailSelect = {
  id: true,
  title: true,
  description: true,
  contentType: true,
  content: true,
  url: true,
  fileName: true,
  fileSize: true,
  language: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  updatedAt: true,
  itemType: { select: { name: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
  collections: {
    select: { collection: { select: { id: true, name: true } } },
    orderBy: { collection: { name: "asc" } },
  },
} satisfies Prisma.ItemSelect;

type ItemDetailRow = Prisma.ItemGetPayload<{ select: typeof itemDetailSelect }>;

function toItemDetail({ itemType, tags, collections, createdAt, updatedAt, ...rest }: ItemDetailRow): ItemDetail {
  return {
    ...rest,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    typeName: itemType.name,
    tags: tags.map((tag) => tag.name),
    collections: collections.map(({ collection }) => collection),
  };
}

/** One of the user's items with everything the item drawer shows; null if missing or not theirs. */
export async function getItemDetail(userId: string, itemId: string): Promise<ItemDetail | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: itemDetailSelect,
  });
  return item ? toItemDetail(item) : null;
}

/** Full text content or URL of one of the user's items for quick copy; null if none or not theirs. */
export async function getItemCopyText(userId: string, itemId: string): Promise<string | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { content: true, url: true },
  });
  return item?.content || item?.url || null;
}

/** The type name of one of the user's items; null if missing or not theirs. */
export async function getOwnedItemTypeName(userId: string, itemId: string): Promise<string | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { itemType: { select: { name: true } } },
  });
  return item?.itemType.name ?? null;
}

export interface ItemUpdate {
  title: string;
  description: string | null;
  /** Type-specific fields are left out when the item's type doesn't have them. */
  content?: string | null;
  language?: string | null;
  url?: string | null;
  tags: string[];
  /** The user's collections the item should be in; the caller checks they're the user's. */
  collectionIds: string[];
}

/**
 * Saves the user's item, replaces its tags (creating tags that don't exist yet) and sets its
 * collections: memberships no longer chosen are removed, new ones added, kept ones untouched
 * (so their `addedAt` stays). Throws Prisma's P2025 if the item is missing or not theirs.
 */
export async function updateItem(userId: string, itemId: string, data: ItemUpdate): Promise<ItemDetail> {
  const { tags, collectionIds, ...fields } = data;
  const item = await prisma.$transaction(async (tx) => {
    // Runs first: throws if the item isn't the user's, before any collection link changes.
    await tx.item.update({ where: { id: itemId, userId }, data: { tags: { set: [] } } });
    await tx.itemCollection.deleteMany({ where: { itemId, collectionId: { notIn: collectionIds } } });
    await tx.itemCollection.createMany({
      data: collectionIds.map((collectionId) => ({ itemId, collectionId })),
      skipDuplicates: true,
    });
    return tx.item.update({
      where: { id: itemId, userId },
      data: {
        ...fields,
        tags: {
          connectOrCreate: tags.map((name) => ({ where: { name }, create: { name } })),
        },
      },
      select: itemDetailSelect,
    });
  });
  return toItemDetail(item);
}

/**
 * Replaces a prompt item's content (an accepted AI optimization) and returns the updated item.
 * Null when the item is missing, not the user's or not a prompt.
 */
export async function updatePromptContent(
  userId: string,
  itemId: string,
  content: string,
): Promise<ItemDetail | null> {
  const { count } = await prisma.item.updateMany({
    where: { id: itemId, userId, itemType: { name: "prompt" } },
    data: { content },
  });
  if (count === 0) return null;
  const item = await prisma.item.findFirst({ where: { id: itemId, userId }, select: itemDetailSelect });
  return item ? toItemDetail(item) : null;
}

export interface ItemCreate extends ItemUpdate {
  /** Name of a system item type, e.g. "snippet". */
  typeName: string;
  /** The uploaded file, for file and image items; its R2 key is stored in `fileUrl`. */
  file?: UploadedFile | null;
}

function getContentType(typeName: string): ItemDetail["contentType"] {
  const fields = getItemTypeFields(typeName);
  if (fields.file) return "FILE";
  return fields.url ? "URL" : "TEXT";
}

/**
 * Creates an item of a system type for the user (connecting or creating its tags, adding it
 * to the chosen collections) and returns it. Throws if the system type doesn't exist.
 */
export async function createItem(userId: string, data: ItemCreate): Promise<ItemDetail> {
  const { typeName, tags, file, collectionIds, ...fields } = data;
  const itemType = await prisma.itemType.findFirst({
    where: { name: typeName, isSystem: true, userId: null },
    select: { id: true },
  });
  if (!itemType) throw new Error(`System item type "${typeName}" not found`);

  const item = await prisma.item.create({
    data: {
      ...fields,
      ...(file && { fileUrl: file.key, fileName: file.fileName, fileSize: file.fileSize }),
      contentType: getContentType(typeName),
      userId,
      itemTypeId: itemType.id,
      tags: {
        connectOrCreate: tags.map((name) => ({ where: { name }, create: { name } })),
      },
      collections: {
        create: collectionIds.map((collectionId) => ({ collectionId })),
      },
    },
    select: itemDetailSelect,
  });
  return toItemDetail(item);
}

export interface DeletedItem {
  /** False if the item was missing or not the user's. */
  deleted: boolean;
  /** R2 key of the item's uploaded file, for the caller to remove; null if it had none. */
  fileKey: string | null;
}

/**
 * Deletes one of the user's items; its collection and tag links go with it.
 * Returns the item's R2 file key so the caller can remove the stored file.
 */
export async function deleteItem(userId: string, itemId: string): Promise<DeletedItem> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { fileUrl: true },
  });
  if (!item) return { deleted: false, fileKey: null };

  const { count } = await prisma.item.deleteMany({ where: { id: itemId, userId } });
  return { deleted: count > 0, fileKey: count > 0 ? item.fileUrl : null };
}

/** Sets one of the user's items as a favorite or not; false if it's missing or not theirs. */
export async function setItemFavorite(userId: string, itemId: string, isFavorite: boolean): Promise<boolean> {
  const { count } = await prisma.item.updateMany({ where: { id: itemId, userId }, data: { isFavorite } });
  return count > 0;
}

/** Pins or unpins one of the user's items; false when it's missing or someone else's. */
export async function setItemPin(userId: string, itemId: string, isPinned: boolean): Promise<boolean> {
  const { count } = await prisma.item.updateMany({ where: { id: itemId, userId }, data: { isPinned } });
  return count > 0;
}

/** Whether any item stores this R2 key, i.e. the upload is no longer a draft. */
export async function isFileKeyInUse(key: string): Promise<boolean> {
  const count = await prisma.item.count({ where: { fileUrl: key } });
  return count > 0;
}

export interface ItemFile {
  key: string;
  fileName: string;
}

/** The R2 key and file name of one of the user's file or image items; null if none. */
export async function getItemFile(userId: string, itemId: string): Promise<ItemFile | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId, contentType: "FILE" },
    select: { fileUrl: true, fileName: true },
  });
  if (!item?.fileUrl) return null;
  return { key: item.fileUrl, fileName: item.fileName ?? "file" };
}

/** The user's newest items for the dashboard, without pinned ones (they have their own Pinned section). */
export const getRecentItems = cache(
  async (userId: string, limit: number): Promise<DashboardItem[]> => {
    const items = await prisma.item.findMany({
      where: { userId, isPinned: false },
      orderBy: newestFirst,
      take: limit,
      select: dashboardItemSelect,
    });
    return toDashboardItems(items);
  },
);
