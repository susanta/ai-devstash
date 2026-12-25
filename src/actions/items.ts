"use server";

import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import { UPLOADS_PRO_ERROR, getItemLimitError, hasProAccess } from "@/lib/billing/usage-limits";
import { getItemTypeFields } from "@/lib/constants/item-types";
import { areCollectionsOwnedBy } from "@/lib/db/collections";
import {
  createItem as createItemInDb,
  deleteItem as deleteItemInDb,
  getItemCopyText as getItemCopyTextInDb,
  getOwnedItemTypeName,
  setItemFavorite as setItemFavoriteInDb,
  setItemPin as setItemPinInDb,
  updateItem as updateItemInDb,
  updatePromptContent as updatePromptContentInDb,
  type ItemUpdate,
} from "@/lib/db/items";
import { deleteFromR2 } from "@/lib/r2";
import { UPLOAD_RULES, getFileExtension, isUploadKind, isUserUploadKey } from "@/lib/uploads";
import {
  createItemSchema,
  formDataToUpdateItemInput,
  promptContentSchema,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemData,
  type UpdateItemInput,
} from "@/lib/validations/items";
import type { FavoriteResult } from "@/types/favorite";
import type { PinResult } from "@/types/pin";
import type { ItemDetail } from "@/types/item";

export type UpdateItemFieldErrors = Partial<Record<keyof UpdateItemInput, string[]>>;

export type UpdateItemResult =
  | { success: true; data: ItemDetail }
  | { success: false; error: string; fieldErrors?: UpdateItemFieldErrors };

const NOT_SIGNED_IN_ERROR = "You need to be signed in to do that.";
const INVALID_INPUT_ERROR = "Please fix the highlighted fields.";
const NOT_FOUND_ERROR = "This item no longer exists.";
const UPDATE_ITEM_ERROR = "Could not save your changes. Please try again.";
const DELETE_ITEM_ERROR = "Could not delete this item. Please try again.";
const FAVORITE_ITEM_ERROR = "Could not update this favorite. Please try again.";
const PIN_ITEM_ERROR = "Could not update this pin. Please try again.";
const INVALID_PROMPT_CONTENT_ERROR = "The prompt can't be empty or longer than 100,000 characters.";
const CREATE_ITEM_ERROR = "Could not create this item. Please try again.";
const INVALID_UPLOAD_ERROR = "Upload the file again.";
const INVALID_COLLECTIONS_ERROR = "Some collections no longer exist. Choose them again.";

/** Field error for collection ids that aren't (or are no longer) the user's. */
function invalidCollectionsResult(): { success: false; error: string; fieldErrors: { collectionIds: string[] } } {
  return { success: false, error: INVALID_INPUT_ERROR, fieldErrors: { collectionIds: [INVALID_COLLECTIONS_ERROR] } };
}

export type CreateItemFieldErrors = Partial<Record<keyof CreateItemInput, string[]>>;

export type CreateItemResult =
  | { success: true; data: ItemDetail }
  | { success: false; error: string; fieldErrors?: CreateItemFieldErrors };

export type DeleteItemResult = { success: true; data: { id: string } } | { success: false; error: string };

export type ItemCopyTextResult = { success: true; data: { text: string } } | { success: false; error: string };

const COPY_ITEM_ERROR = "Could not copy this item. Please try again.";
const NOTHING_TO_COPY_ERROR = "This item has nothing to copy.";

/** Keeps only the fields this item's type has, so e.g. a link can't be given content. */
function toItemUpdate(typeName: string, data: UpdateItemData): ItemUpdate {
  const fields = getItemTypeFields(typeName);
  return {
    title: data.title,
    description: data.description,
    tags: data.tags,
    collectionIds: data.collectionIds,
    ...(fields.content && { content: data.content }),
    ...(fields.language && { language: data.language }),
    ...(fields.url && { url: data.url }),
  };
}

/** Creates an item from the New item dialog and returns it. */
export async function createItem(input: CreateItemInput): Promise<CreateItemResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  const parsed = createItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: INVALID_INPUT_ERROR,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const { typeName } = parsed.data;
  const file = getItemTypeFields(typeName).file ? parsed.data.file : null;
  if (file && !isOwnUploadOfKind(userId, file.key, typeName)) {
    return { success: false, error: INVALID_INPUT_ERROR, fieldErrors: { file: [INVALID_UPLOAD_ERROR] } };
  }

  // Checked apart from the insert so a lookup failure doesn't delete the user's upload.
  try {
    const refused = await getFreePlanRefusal(userId, file !== null);
    if (refused) {
      if (file) await removeStoredFile(file.key);
      return refused;
    }
    if (!(await areCollectionsOwnedBy(userId, parsed.data.collectionIds))) return invalidCollectionsResult();
  } catch (error) {
    console.error("Checking item collections failed", error);
    return { success: false, error: CREATE_ITEM_ERROR };
  }

  try {
    const item = await createItemInDb(userId, { typeName, file, ...toItemUpdate(typeName, parsed.data) });
    return { success: true, data: item };
  } catch (error) {
    console.error("Create item failed", error);
    if (file) await removeStoredFile(file.key);
    return { success: false, error: CREATE_ITEM_ERROR };
  }
}

/**
 * Free-plan refusal for a new item (item limit, then file/image uploads), or null when allowed.
 * Always null while PRO_GATING_ENABLED is off.
 */
async function getFreePlanRefusal(userId: string, hasFile: boolean): Promise<CreateItemResult | null> {
  const limitError = await getItemLimitError(userId);
  if (limitError) return { success: false, error: limitError };
  if (hasFile && !(await hasProAccess(userId))) {
    return { success: false, error: UPLOADS_PRO_ERROR, fieldErrors: { file: [UPLOADS_PRO_ERROR] } };
  }
  return null;
}

/** The key must be one of this user's uploads, with an extension allowed for the item's type. */
function isOwnUploadOfKind(userId: string, key: string, typeName: string): boolean {
  if (!isUploadKind(typeName) || !isUserUploadKey(userId, key)) return false;
  return getFileExtension(key) in UPLOAD_RULES[typeName].extensions;
}

/** Removes a stored file; a failure is logged, not shown, since the item change already happened. */
async function removeStoredFile(key: string): Promise<void> {
  try {
    await deleteFromR2(key);
  } catch (error) {
    console.error("Deleting file from R2 failed", { key }, error);
  }
}

/** Saves edits from the item drawer and returns the updated item. */
export async function updateItem(itemId: string, input: UpdateItemInput): Promise<UpdateItemResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  const parsed = updateItemSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: INVALID_INPUT_ERROR,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  if (typeof itemId !== "string" || !itemId) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const typeName = await getOwnedItemTypeName(userId, itemId);
    if (!typeName) return { success: false, error: NOT_FOUND_ERROR };
    if (!(await areCollectionsOwnedBy(userId, parsed.data.collectionIds))) return invalidCollectionsResult();

    const item = await updateItemInDb(userId, itemId, toItemUpdate(typeName, parsed.data));
    return { success: true, data: item };
  } catch (error) {
    console.error("Update item failed", error);
    return { success: false, error: UPDATE_ITEM_ERROR };
  }
}

/** Deletes one of the signed-in user's items from the item drawer. */
export async function deleteItem(itemId: string): Promise<DeleteItemResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof itemId !== "string" || !itemId) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const { deleted, fileKey } = await deleteItemInDb(userId, itemId);
    if (!deleted) return { success: false, error: NOT_FOUND_ERROR };
    if (fileKey) await removeStoredFile(fileKey);
    return { success: true, data: { id: itemId } };
  } catch (error) {
    console.error("Delete item failed", error);
    return { success: false, error: DELETE_ITEM_ERROR };
  }
}

/** Sets one of the signed-in user's items as a favorite or not (the item drawer's Favorite button). */
export async function setItemFavorite(itemId: string, isFavorite: boolean): Promise<FavoriteResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof itemId !== "string" || !itemId) return { success: false, error: NOT_FOUND_ERROR };
  if (typeof isFavorite !== "boolean") return { success: false, error: FAVORITE_ITEM_ERROR };

  try {
    const updated = await setItemFavoriteInDb(userId, itemId, isFavorite);
    if (!updated) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: itemId, isFavorite } };
  } catch (error) {
    console.error("Favorite item failed", error);
    return { success: false, error: FAVORITE_ITEM_ERROR };
  }
}

/**
 * Pins or unpins one of the user's items. Takes the new value rather than flipping it, so a
 * repeated click can't undo itself; pinned items list first and show in the dashboard's Pinned.
 */
export async function toggleItemPin(itemId: string, isPinned: boolean): Promise<PinResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof itemId !== "string" || !itemId) return { success: false, error: NOT_FOUND_ERROR };
  if (typeof isPinned !== "boolean") return { success: false, error: PIN_ITEM_ERROR };

  try {
    const updated = await setItemPinInDb(userId, itemId, isPinned);
    if (!updated) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: itemId, isPinned } };
  } catch (error) {
    console.error("Pin item failed", error);
    return { success: false, error: PIN_ITEM_ERROR };
  }
}

/**
 * Saves new content for one of the user's prompt items, from the drawer after the user accepts an
 * AI-optimized prompt. Returns the updated item; other types and other users' items are refused.
 */
export async function savePromptContent(itemId: string, content: string): Promise<UpdateItemResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof itemId !== "string" || !itemId) return { success: false, error: NOT_FOUND_ERROR };
  const parsed = promptContentSchema.safeParse(content);
  if (!parsed.success) return { success: false, error: INVALID_PROMPT_CONTENT_ERROR };

  try {
    const item = await updatePromptContentInDb(userId, itemId, parsed.data);
    if (!item) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: item };
  } catch (error) {
    console.error("Save prompt content failed", error);
    return { success: false, error: UPDATE_ITEM_ERROR };
  }
}

/** Full text content or URL of one of the user's items, fetched when a card's copy button is clicked. */
export async function getItemCopyText(itemId: string): Promise<ItemCopyTextResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof itemId !== "string" || !itemId) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const text = await getItemCopyTextInDb(userId, itemId);
    if (!text) return { success: false, error: NOTHING_TO_COPY_ERROR };
    return { success: true, data: { text } };
  } catch (error) {
    console.error("Loading item copy text failed", error);
    return { success: false, error: COPY_ITEM_ERROR };
  }
}

/** Form action for the item drawer's edit form (`<form action>`); validation happens in `updateItem`. */
export async function updateItemFromForm(itemId: string, formData: FormData): Promise<UpdateItemResult> {
  return updateItem(itemId, formDataToUpdateItemInput(formData));
}
