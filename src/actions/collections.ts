"use server";

import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import { getCollectionLimitError } from "@/lib/billing/usage-limits";
import {
  createCollection as createCollectionInDb,
  deleteCollection as deleteCollectionInDb,
  getCollectionOptions as getCollectionOptionsInDb,
  setCollectionFavorite as setCollectionFavoriteInDb,
  updateCollection as updateCollectionInDb,
  type CollectionOption,
  type CollectionSummary,
} from "@/lib/db/collections";
import {
  createCollectionSchema,
  updateCollectionSchema,
  type CreateCollectionInput,
  type UpdateCollectionData,
  type UpdateCollectionInput,
} from "@/lib/validations/collections";
import type { FavoriteResult } from "@/types/favorite";

export type CreateCollectionFieldErrors = Partial<Record<keyof CreateCollectionInput, string[]>>;

export type CreateCollectionResult =
  | { success: true; data: CollectionSummary }
  | { success: false; error: string; fieldErrors?: CreateCollectionFieldErrors };

export type UpdateCollectionFieldErrors = Partial<Record<keyof UpdateCollectionInput, string[]>>;

export type UpdateCollectionResult =
  | { success: true; data: UpdateCollectionData & { id: string } }
  | { success: false; error: string; fieldErrors?: UpdateCollectionFieldErrors };

export type DeleteCollectionResult = { success: true; data: { id: string } } | { success: false; error: string };

const NOT_SIGNED_IN_ERROR = "You need to be signed in to do that.";
const INVALID_INPUT_ERROR = "Please fix the highlighted fields.";
const NOT_FOUND_ERROR = "This collection no longer exists.";
const CREATE_COLLECTION_ERROR = "Could not create this collection. Please try again.";
const UPDATE_COLLECTION_ERROR = "Could not save your changes. Please try again.";
const DELETE_COLLECTION_ERROR = "Could not delete this collection. Please try again.";
const FAVORITE_COLLECTION_ERROR = "Could not update this favorite. Please try again.";
const LOAD_COLLECTIONS_ERROR = "Could not load your collections.";

export type CollectionOptionsResult =
  | { success: true; data: CollectionOption[] }
  | { success: false; error: string };

/** The signed-in user's collections (id and name) for the item forms' collections picker. */
export async function getCollectionOptions(): Promise<CollectionOptionsResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  try {
    return { success: true, data: await getCollectionOptionsInDb(userId) };
  } catch (error) {
    console.error("Loading collection options failed", error);
    return { success: false, error: LOAD_COLLECTIONS_ERROR };
  }
}

/** Creates a collection for the signed-in user from the New collection dialog. */
export async function createCollection(input: CreateCollectionInput): Promise<CreateCollectionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  const parsed = createCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: INVALID_INPUT_ERROR,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    // Free plan collection limit (no-op while PRO_GATING_ENABLED is off).
    const limitError = await getCollectionLimitError(userId);
    if (limitError) return { success: false, error: limitError };

    const collection = await createCollectionInDb(userId, parsed.data);
    return { success: true, data: collection };
  } catch (error) {
    console.error("Create collection failed", error);
    return { success: false, error: CREATE_COLLECTION_ERROR };
  }
}

/** Saves the Edit collection dialog's name and description for one of the user's collections. */
export async function updateCollection(
  collectionId: string,
  input: UpdateCollectionInput,
): Promise<UpdateCollectionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof collectionId !== "string" || !collectionId) return { success: false, error: NOT_FOUND_ERROR };

  const parsed = updateCollectionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      error: INVALID_INPUT_ERROR,
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const updated = await updateCollectionInDb(userId, collectionId, parsed.data);
    if (!updated) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: collectionId, ...parsed.data } };
  } catch (error) {
    console.error("Update collection failed", error);
    return { success: false, error: UPDATE_COLLECTION_ERROR };
  }
}

/** Sets one of the user's collections as a favorite or not (collection page and card menus). */
export async function setCollectionFavorite(
  collectionId: string,
  isFavorite: boolean,
): Promise<FavoriteResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof collectionId !== "string" || !collectionId) return { success: false, error: NOT_FOUND_ERROR };
  if (typeof isFavorite !== "boolean") return { success: false, error: FAVORITE_COLLECTION_ERROR };

  try {
    const updated = await setCollectionFavoriteInDb(userId, collectionId, isFavorite);
    if (!updated) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: collectionId, isFavorite } };
  } catch (error) {
    console.error("Favorite collection failed", error);
    return { success: false, error: FAVORITE_COLLECTION_ERROR };
  }
}

/** Deletes one of the user's collections; its items are kept, only their links to it are removed. */
export async function deleteCollection(collectionId: string): Promise<DeleteCollectionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (typeof collectionId !== "string" || !collectionId) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const deleted = await deleteCollectionInDb(userId, collectionId);
    if (!deleted) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: collectionId } };
  } catch (error) {
    console.error("Delete collection failed", error);
    return { success: false, error: DELETE_COLLECTION_ERROR };
  }
}
