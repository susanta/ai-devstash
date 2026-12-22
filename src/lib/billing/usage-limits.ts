import { isProItemType } from "@/lib/constants/item-types";
import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { getUserIsPro } from "@/lib/db/users";
import { FREE_COLLECTION_LIMIT, FREE_ITEM_LIMIT } from "@/lib/pricing";

export const ITEM_LIMIT_ERROR = `Free plan limit reached: ${FREE_ITEM_LIMIT} items. Upgrade to Pro for unlimited items.`;
export const COLLECTION_LIMIT_ERROR = `Free plan limit reached: ${FREE_COLLECTION_LIMIT} collections. Upgrade to Pro for unlimited collections.`;
export const PRO_FEATURE_ERROR = "This is a Pro feature. Upgrade to Pro to use it.";
export const UPLOADS_PRO_ERROR = "File and image uploads are a Pro feature.";

/**
 * Free-tier limits apply only when PRO_GATING_ENABLED is exactly "true" (trimmed, any case).
 * Unset or any other value keeps every feature open, as the spec asks for during development.
 */
export function isProGatingEnabled(): boolean {
  return process.env.PRO_GATING_ENABLED?.trim().toLowerCase() === "true";
}

/** True when a free user already has `limit` or more; Pro users are never over a limit. */
export function isOverLimit(count: number, limit: number, isPro: boolean): boolean {
  return !isPro && count >= limit;
}

/** Whether the user may use Pro-only features: always while gating is off, otherwise from the DB. */
export async function hasProAccess(userId: string): Promise<boolean> {
  if (!isProGatingEnabled()) return true;
  return getUserIsPro(userId);
}

/** Whether the user may open a type's pages: Pro-only types (files, images) need Pro access. */
export async function canAccessItemType(userId: string, typeName: string): Promise<boolean> {
  if (!isProItemType(typeName)) return true;
  return hasProAccess(userId);
}

/** null when the user may create another item, otherwise the message to show. */
export async function getItemLimitError(userId: string): Promise<string | null> {
  if (await hasProAccess(userId)) return null;
  const { totalItems } = await getItemStats(userId);
  return isOverLimit(totalItems, FREE_ITEM_LIMIT, false) ? ITEM_LIMIT_ERROR : null;
}

/** null when the user may create another collection, otherwise the message to show. */
export async function getCollectionLimitError(userId: string): Promise<string | null> {
  if (await hasProAccess(userId)) return null;
  const { totalCollections } = await getCollectionStats(userId);
  return isOverLimit(totalCollections, FREE_COLLECTION_LIMIT, false) ? COLLECTION_LIMIT_ERROR : null;
}
