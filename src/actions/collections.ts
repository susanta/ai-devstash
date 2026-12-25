"use server";

import {
  FAVORITE_ERROR,
  NOT_SIGNED_IN_ERROR,
  SAVE_CHANGES_ERROR,
  invalidInputResult,
  isNonEmptyId,
} from "@/lib/actions/results";
import { runOwnedToggle } from "@/lib/actions/owned-toggle";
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
import type { ActionResult, FieldErrors, FormActionResult } from "@/types/action-result";
import type { FavoriteResult } from "@/types/favorite";

export type CreateCollectionFieldErrors = FieldErrors<CreateCollectionInput>;

export type CreateCollectionResult = FormActionResult<CollectionSummary, CreateCollectionFieldErrors>;

export type UpdateCollectionFieldErrors = FieldErrors<UpdateCollectionInput>;

export type UpdateCollectionResult = FormActionResult<
  UpdateCollectionData & { id: string },
  UpdateCollectionFieldErrors
>;

export type DeleteCollectionResult = ActionResult<{ id: string }>;

const NOT_FOUND_ERROR = "This collection no longer exists.";
const CREATE_COLLECTION_ERROR = "Could not create this collection. Please try again.";
const DELETE_COLLECTION_ERROR = "Could not delete this collection. Please try again.";
const LOAD_COLLECTIONS_ERROR = "Could not load your collections.";

export type CollectionOptionsResult = ActionResult<CollectionOption[]>;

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
  if (!parsed.success) return invalidInputResult(parsed.error);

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

  if (!isNonEmptyId(collectionId)) return { success: false, error: NOT_FOUND_ERROR };

  const parsed = updateCollectionSchema.safeParse(input);
  if (!parsed.success) return invalidInputResult(parsed.error);

  try {
    const updated = await updateCollectionInDb(userId, collectionId, parsed.data);
    if (!updated) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: collectionId, ...parsed.data } };
  } catch (error) {
    console.error("Update collection failed", error);
    return { success: false, error: SAVE_CHANGES_ERROR };
  }
}

/** Sets one of the user's collections as a favorite or not (collection page and card menus). */
export async function setCollectionFavorite(
  collectionId: string,
  isFavorite: boolean,
): Promise<FavoriteResult> {
  return runOwnedToggle({
    id: collectionId,
    value: isFavorite,
    field: "isFavorite",
    update: setCollectionFavoriteInDb,
    notFoundError: NOT_FOUND_ERROR,
    failError: FAVORITE_ERROR,
    logLabel: "Favorite collection failed",
  });
}

/** Deletes one of the user's collections; its items are kept, only their links to it are removed. */
export async function deleteCollection(collectionId: string): Promise<DeleteCollectionResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  if (!isNonEmptyId(collectionId)) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const deleted = await deleteCollectionInDb(userId, collectionId);
    if (!deleted) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: { id: collectionId } };
  } catch (error) {
    console.error("Delete collection failed", error);
    return { success: false, error: DELETE_COLLECTION_ERROR };
  }
}
