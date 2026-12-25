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
