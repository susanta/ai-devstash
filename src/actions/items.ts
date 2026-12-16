"use server";

import { z } from "zod";

import { auth } from "@/auth";
import { getItemTypeFields } from "@/lib/constants/item-types";
import {
  createItem as createItemInDb,
  deleteItem as deleteItemInDb,
  getOwnedItemTypeName,
  updateItem as updateItemInDb,
  type ItemUpdate,
} from "@/lib/db/items";
import {
  createItemSchema,
  formDataToUpdateItemInput,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemData,
  type UpdateItemInput,
} from "@/lib/validations/items";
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
const CREATE_ITEM_ERROR = "Could not create this item. Please try again.";

export type CreateItemFieldErrors = Partial<Record<keyof CreateItemInput, string[]>>;

export type CreateItemResult =
  | { success: true; data: ItemDetail }
  | { success: false; error: string; fieldErrors?: CreateItemFieldErrors };

export type DeleteItemResult = { success: true; data: { id: string } } | { success: false; error: string };

/** Keeps only the fields this item's type has, so e.g. a link can't be given content. */
function toItemUpdate(typeName: string, data: UpdateItemData): ItemUpdate {
  const fields = getItemTypeFields(typeName);
  return {
    title: data.title,
    description: data.description,
    tags: data.tags,
    ...(fields.content && { content: data.content }),
    ...(fields.language && { language: data.language }),
    ...(fields.url && { url: data.url }),
  };
}

/** Creates an item from the New item dialog and returns it. */
export async function createItem(input: CreateItemInput): Promise<CreateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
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
  try {
    const item = await createItemInDb(userId, { typeName, ...toItemUpdate(typeName, parsed.data) });
    return { success: true, data: item };
  } catch (error) {
    console.error("Create item failed", error);
    return { success: false, error: CREATE_ITEM_ERROR };
  }
}

/** Saves edits from the item drawer and returns the updated item. */
export async function updateItem(itemId: string, input: UpdateItemInput): Promise<UpdateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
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

    const item = await updateItemInDb(userId, itemId, toItemUpdate(typeName, parsed.data));
    return { success: true, data: item };
  } catch (error) {
    console.error("Update item failed", error);
    return { success: false, error: UPDATE_ITEM_ERROR };
  }
}

/** Deletes one of the signed-in user's items from the item drawer. */
export async function deleteItem(itemId: string): Promise<DeleteItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof itemId !== "string" || !itemId) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const deleted = await deleteItemInDb(userId, itemId);
    if (!deleted) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: itemId } };
  } catch (error) {
    console.error("Delete item failed", error);
    return { success: false, error: DELETE_ITEM_ERROR };
  }
}

/** Form action for the item drawer's edit form (`<form action>`); validation happens in `updateItem`. */
export async function updateItemFromForm(itemId: string, formData: FormData): Promise<UpdateItemResult> {
  return updateItem(itemId, formDataToUpdateItemInput(formData));
}
