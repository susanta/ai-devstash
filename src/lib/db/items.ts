import { cache } from "react";
import type { Prisma } from "@/generated/prisma/client";
import { getItemTypeNameFromSlug, getSystemTypeOrder } from "@/lib/constants/item-types";
import { prisma } from "@/lib/prisma";
import type { ItemDetail } from "@/types/item";

export interface ItemStats {
  totalItems: number;
  favoriteItems: number;
}

export interface DashboardItem {
  id: string;
  title: string;
  description: string | null;
  /** Text content, URL or file name — whatever best previews the item */
  preview: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  updatedAt: Date;
  typeName: string;
  tags: string[];
}

const dashboardItemSelect = {
  id: true,
  title: true,
  description: true,
  content: true,
  url: true,
  fileName: true,
  isFavorite: true,
  isPinned: true,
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

function toDashboardItem({ content, url, fileName, itemType, tags, ...item }: DashboardItemRow): DashboardItem {
  return {
    ...item,
    preview: content ?? url ?? fileName,
    typeName: itemType.name,
    tags: tags.map((tag) => tag.name),
  };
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
    return items.map(toDashboardItem);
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

/** The user's items of one type, pinned first, then newest first. */
export const getItemsByType = cache(
  async (userId: string, itemTypeId: string): Promise<DashboardItem[]> => {
    const items = await prisma.item.findMany({
      where: { userId, itemTypeId },
      orderBy: [{ isPinned: "desc" }, ...newestFirst],
      select: dashboardItemSelect,
    });
    return items.map(toDashboardItem);
  },
);

/** One of the user's items with everything the item drawer shows; null if missing or not theirs. */
export async function getItemDetail(userId: string, itemId: string): Promise<ItemDetail | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: {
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
    },
  });
  if (!item) return null;

  const { itemType, tags, collections, createdAt, updatedAt, ...rest } = item;
  return {
    ...rest,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    typeName: itemType.name,
    tags: tags.map((tag) => tag.name),
    collections: collections.map(({ collection }) => collection),
  };
}

export const getRecentItems = cache(
  async (userId: string, limit: number): Promise<DashboardItem[]> => {
    const items = await prisma.item.findMany({
      where: { userId },
      orderBy: newestFirst,
      take: limit,
      select: dashboardItemSelect,
    });
    return items.map(toDashboardItem);
  },
);
