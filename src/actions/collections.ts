"use server";

import { z } from "zod";

import { getSessionUserId } from "@/lib/auth/session";
import {
  createCollection as createCollectionInDb,
  getCollectionOptions as getCollectionOptionsInDb,
  type CollectionOption,
  type CollectionSummary,
} from "@/lib/db/collections";
import { createCollectionSchema, type CreateCollectionInput } from "@/lib/validations/collections";

export type CreateCollectionFieldErrors = Partial<Record<keyof CreateCollectionInput, string[]>>;

export type CreateCollectionResult =
  | { success: true; data: CollectionSummary }
  | { success: false; error: string; fieldErrors?: CreateCollectionFieldErrors };

const NOT_SIGNED_IN_ERROR = "You need to be signed in to do that.";
const INVALID_INPUT_ERROR = "Please fix the highlighted fields.";
const CREATE_COLLECTION_ERROR = "Could not create this collection. Please try again.";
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
    const collection = await createCollectionInDb(userId, parsed.data);
    return { success: true, data: collection };
  } catch (error) {
    console.error("Create collection failed", error);
    return { success: false, error: CREATE_COLLECTION_ERROR };
  }
}
