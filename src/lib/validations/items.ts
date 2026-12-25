import { z } from "zod";

import { CREATABLE_ITEM_TYPES, getItemTypeFields } from "@/lib/constants/item-types";
import { UPLOAD_RULES } from "@/lib/uploads";
import { isSafeHttpUrl } from "@/lib/url";

export const ITEM_TITLE_MAX_LENGTH = 200;
export const ITEM_DESCRIPTION_MAX_LENGTH = 2_000;
export const ITEM_CONTENT_MAX_LENGTH = 100_000;
export const ITEM_LANGUAGE_MAX_LENGTH = 50;
export const ITEM_URL_MAX_LENGTH = 2_048;
export const ITEM_TAG_MAX_LENGTH = 50;
export const ITEM_MAX_TAGS = 20;
export const ITEM_MAX_COLLECTIONS = 100;
const COLLECTION_ID_MAX_LENGTH = 100;

/** Trimmed optional text; blank becomes null. */
function optionalTrimmedText(max: number, label: string) {
  return z
    .string()
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .nullish()
    .transform((value) => value || null);
}

/** Removes repeats, keeping the first. Case is kept, so tags "React" and "react" differ. */
function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}

/** New content for a prompt item (an accepted AI optimization): trimmed, not blank, within the content limit. */
export const promptContentSchema = z.string().trim().min(1).max(ITEM_CONTENT_MAX_LENGTH);

export const updateItemSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(ITEM_TITLE_MAX_LENGTH, `Title must be at most ${ITEM_TITLE_MAX_LENGTH} characters`),
  description: optionalTrimmedText(ITEM_DESCRIPTION_MAX_LENGTH, "Description"),
  // Content isn't trimmed: leading indentation matters in code. Whitespace-only becomes null.
  content: z
    .string()
    .max(ITEM_CONTENT_MAX_LENGTH, `Content must be at most ${ITEM_CONTENT_MAX_LENGTH} characters`)
    .nullish()
    .transform((value) => (value?.trim() ? value : null)),
  language: optionalTrimmedText(ITEM_LANGUAGE_MAX_LENGTH, "Language"),
  url: optionalTrimmedText(ITEM_URL_MAX_LENGTH, "URL").refine(
    (value) => value === null || isSafeHttpUrl(value),
    "Enter a valid http:// or https:// URL",
  ),
  tags: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Tags can't be empty")
        .max(ITEM_TAG_MAX_LENGTH, `Tags must be at most ${ITEM_TAG_MAX_LENGTH} characters`),
    )
    .max(ITEM_MAX_TAGS, `Use at most ${ITEM_MAX_TAGS} tags`)
    .transform(dedupe),
  // Ids of the user's collections to keep the item in; the action checks they're the user's.
  collectionIds: z
    .array(z.string().min(1, "Choose a valid collection").max(COLLECTION_ID_MAX_LENGTH, "Choose a valid collection"))
    .max(ITEM_MAX_COLLECTIONS, `Choose at most ${ITEM_MAX_COLLECTIONS} collections`)
    .default([])
    .transform(dedupe),
});

export type UpdateItemInput = z.input<typeof updateItemSchema>;
export type UpdateItemData = z.output<typeof updateItemSchema>;

/** A file already stored by `POST /api/upload`; the action also checks the key is the user's. */
const uploadedFileSchema = z.object({
  key: z.string().min(1).max(300),
  fileName: z.string().trim().min(1).max(200),
  fileSize: z.number().int().positive().max(UPLOAD_RULES.file.maxBytes),
});

/**
 * New item dialog: the same field rules as editing, plus the type; links need a URL,
 * files and images need an uploaded file.
 */
export const createItemSchema = updateItemSchema
  .extend({
    typeName: z.enum(CREATABLE_ITEM_TYPES, "Choose an item type"),
    file: uploadedFileSchema.nullish().transform((value) => value ?? null),
  })
  .refine((data) => data.typeName !== "link" || data.url !== null, {
    message: "URL is required",
    path: ["url"],
  })
  .refine((data) => !getItemTypeFields(data.typeName).file || data.file !== null, {
    message: "Upload a file first",
    path: ["file"],
  });

export type CreateItemInput = z.input<typeof createItemSchema>;
export type CreateItemData = z.output<typeof createItemSchema>;

function formText(formData: FormData, name: string): string | null {
  const value = formData.get(name);
  return typeof value === "string" ? value : null;
}

/**
 * Reads the item edit form. Fields the form didn't render (e.g. `url` on a snippet) come back
 * null; the schema still validates everything, and the action drops fields the type doesn't have.
 */
export function formDataToUpdateItemInput(formData: FormData): UpdateItemInput {
  return {
    title: formText(formData, "title") ?? "",
    description: formText(formData, "description"),
    content: formText(formData, "content"),
    language: formText(formData, "language"),
    url: formText(formData, "url"),
    tags: parseTagsInput(formText(formData, "tags") ?? ""),
    collectionIds: formData.getAll("collectionIds").filter((value): value is string => typeof value === "string"),
  };
}

/** Adds a tag to the comma-separated tags field, unless it's already there (case-insensitive). */
export function addTagToInput(input: string, tag: string): string {
  const tags = parseTagsInput(input);
  const trimmed = tag.trim();
  if (!trimmed || tags.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) return input;
  return [...tags, trimmed].join(", ");
}

/** Turns the comma-separated tags field into a tag list: trimmed, no blanks, no repeats. */
export function parseTagsInput(input: string): string[] {
  return dedupe(
    input
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean),
  );
}
