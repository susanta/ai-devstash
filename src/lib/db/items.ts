import { cache } from "react";
import { prisma } from "@/lib/prisma";

export interface ItemStats {
  totalItems: number;
  favoriteItems: number;
}

export const getItemStats = cache(async (userId: string): Promise<ItemStats> => {
  const [totalItems, favoriteItems] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);
  return { totalItems, favoriteItems };
});
