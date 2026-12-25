import { z } from "zod";

import { getItemTypeFields } from "@/lib/constants/item-types";
import type { ItemFormValues } from "@/types/item";
import {
  parseTagsInput,
  ITEM_CONTENT_MAX_LENGTH,
  ITEM_DESCRIPTION_MAX_LENGTH,
  ITEM_LANGUAGE_MAX_LENGTH,
  ITEM_MAX_TAGS,
  ITEM_TAG_MAX_LENGTH,
  ITEM_TITLE_MAX_LENGTH,
  ITEM_URL_MAX_LENGTH,
} from "@/lib/validations/items";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || undefined);

/** The item as the form has it (possibly unsaved), sent for tag suggestions. Same limits as saving. */
export const autoTagInputSchema = z.object({
  typeName: z.string().trim().min(1).max(50),
  title: z.string().trim().max(ITEM_TITLE_MAX_LENGTH).default(""),
  description: optionalText(ITEM_DESCRIPTION_MAX_LENGTH),
  content: optionalText(ITEM_CONTENT_MAX_LENGTH),
  language: optionalText(ITEM_LANGUAGE_MAX_LENGTH),
  url: optionalText(ITEM_URL_MAX_LENGTH),
  tags: z.array(z.string().trim().max(ITEM_TAG_MAX_LENGTH)).max(ITEM_MAX_TAGS).default([]),
});

export type AutoTagInput = z.infer<typeof autoTagInputSchema>;
export type AutoTagInputValues = z.input<typeof autoTagInputSchema>;

/** True when there is something to tag: a title, description, content or URL. */
export function hasTaggableText(input: AutoTagInput): boolean {
  return Boolean(input.title || input.description || input.content || input.url);
}

/** The create/edit form's values as tag-suggestion input, keeping only the fields the type has. */
export function toAutoTagInput(typeName: string, values: ItemFormValues): AutoTagInputValues {
  const fields = getItemTypeFields(typeName);
  return {
    typeName,
    title: values.title,
    description: values.description,
    content: fields.content ? values.content : null,
    language: fields.language ? values.language : null,
    url: fields.url ? values.url : null,
    tags: parseTagsInput(values.tags),
  };
}

/** Whether the form has anything to suggest tags from (same rule the server applies). */
export function canSuggestTags(typeName: string, values: ItemFormValues): boolean {
  const parsed = autoTagInputSchema.safeParse(toAutoTagInput(typeName, values));
  return parsed.success && hasTaggableText(parsed.data);
}

/** Item types whose content can be explained: actual code and terminal commands. */
export const EXPLAINABLE_ITEM_TYPES = ["snippet", "command"] as const;

export type ExplainableItemType = (typeof EXPLAINABLE_ITEM_TYPES)[number];

export function isExplainableItemType(typeName: string): typeName is ExplainableItemType {
  return (EXPLAINABLE_ITEM_TYPES as readonly string[]).includes(typeName);
}

/** A saved snippet or command, sent from the drawer for a code explanation. */
export const explainCodeInputSchema = z.object({
  typeName: z.enum(EXPLAINABLE_ITEM_TYPES),
  title: z.string().trim().max(ITEM_TITLE_MAX_LENGTH).default(""),
  language: optionalText(ITEM_LANGUAGE_MAX_LENGTH),
  content: z.string().max(ITEM_CONTENT_MAX_LENGTH).refine((value) => value.trim().length > 0),
});

export type ExplainCodeInput = z.infer<typeof explainCodeInputSchema>;
export type ExplainCodeInputValues = z.input<typeof explainCodeInputSchema>;

/** Longest prompt the optimizer accepts; longer ones are refused rather than cut and shortened. */
export const OPTIMIZE_PROMPT_MAX_CHARS = 8_000;

/** A saved prompt item, sent from the drawer for optimization. */
export const optimizePromptInputSchema = z.object({
  title: z.string().trim().max(ITEM_TITLE_MAX_LENGTH).default(""),
  content: z.string().refine((value) => value.trim().length > 0),
});

export type OptimizePromptInput = z.infer<typeof optimizePromptInputSchema>;
export type OptimizePromptInputValues = z.input<typeof optimizePromptInputSchema>;

/** Longest file name sent for a description. */
export const AI_FILE_NAME_MAX_LENGTH = 255;

/**
 * The item as the form has it (possibly unsaved), sent to generate a description. The current
 * description is left out so the model writes a fresh one instead of rewording it.
 */
export const descriptionInputSchema = autoTagInputSchema.omit({ description: true }).extend({
  fileName: optionalText(AI_FILE_NAME_MAX_LENGTH),
});

export type DescriptionInput = z.infer<typeof descriptionInputSchema>;
export type DescriptionInputValues = z.input<typeof descriptionInputSchema>;

/** True when there is something to describe: a title, content, URL or file name. */
export function hasDescribableText(input: DescriptionInput): boolean {
  return Boolean(input.title || input.content || input.url || input.fileName);
}

/**
 * The create/edit form's values as description input, keeping only the fields the type has.
 * `fileName` is the uploaded or stored file's name, for file and image items.
 */
export function toDescriptionInput(
  typeName: string,
  values: ItemFormValues,
  fileName?: string | null,
): DescriptionInputValues {
  const fields = getItemTypeFields(typeName);
  return {
    typeName,
    title: values.title,
    content: fields.content ? values.content : null,
    language: fields.language ? values.language : null,
    url: fields.url ? values.url : null,
    fileName: fields.file ? fileName : null,
    tags: parseTagsInput(values.tags),
  };
}

/** Whether the form has anything to describe (same rule the server applies). */
export function canGenerateDescription(typeName: string, values: ItemFormValues, fileName?: string | null): boolean {
  const parsed = descriptionInputSchema.safeParse(toDescriptionInput(typeName, values, fileName));
  return parsed.success && hasDescribableText(parsed.data);
}
