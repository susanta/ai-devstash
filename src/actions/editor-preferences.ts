"use server";

import { getSessionUserId } from "@/lib/auth/session";
import {
  getEditorPreferences as getEditorPreferencesFromDb,
  updateEditorPreferences as updateEditorPreferencesInDb,
} from "@/lib/db/users";
import { editorPreferencesSchema, type EditorPreferences } from "@/lib/editor-preferences";

export type EditorPreferencesResult =
  | { success: true; data: EditorPreferences }
  | { success: false; error: string };

const NOT_SIGNED_IN_ERROR = "You need to be signed in to do that.";
const INVALID_INPUT_ERROR = "Those editor preferences aren't valid.";
const LOAD_ERROR = "Could not load your editor preferences.";
const SAVE_ERROR = "Could not save your editor preferences. Please try again.";

/** The signed-in user's editor preferences, with defaults for anything not saved yet. */
export async function getEditorPreferences(): Promise<EditorPreferencesResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  try {
    return { success: true, data: await getEditorPreferencesFromDb(userId) };
  } catch (error) {
    console.error("Loading editor preferences failed", error);
    return { success: false, error: LOAD_ERROR };
  }
}

/** Saves the settings page's editor preferences (the whole object, sent on every change). */
export async function updateEditorPreferences(input: EditorPreferences): Promise<EditorPreferencesResult> {
  const userId = await getSessionUserId();
  if (!userId) return { success: false, error: NOT_SIGNED_IN_ERROR };

  const parsed = editorPreferencesSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: INVALID_INPUT_ERROR };

  try {
    const updated = await updateEditorPreferencesInDb(userId, parsed.data);
    if (!updated) return { success: false, error: NOT_SIGNED_IN_ERROR };
    return { success: true, data: parsed.data };
  } catch (error) {
    console.error("Saving editor preferences failed", error);
    return { success: false, error: SAVE_ERROR };
  }
}
