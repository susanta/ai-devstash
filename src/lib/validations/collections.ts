import { z } from "zod";

export const COLLECTION_NAME_MAX_LENGTH = 100;
export const COLLECTION_DESCRIPTION_MAX_LENGTH = 1_000;

/** New collection dialog: a required name and an optional description (blank becomes null). */
export const createCollectionSchema = z.object({
  name: z
    .string("Name is required")
    .trim()
    .min(1, "Name is required")
    .max(COLLECTION_NAME_MAX_LENGTH, `Name must be at most ${COLLECTION_NAME_MAX_LENGTH} characters`),
  description: z
    .string()
    .trim()
    .max(
      COLLECTION_DESCRIPTION_MAX_LENGTH,
      `Description must be at most ${COLLECTION_DESCRIPTION_MAX_LENGTH} characters`,
    )
    .nullish()
    .transform((value) => value || null),
});

export type CreateCollectionInput = z.input<typeof createCollectionSchema>;
export type CreateCollectionData = z.output<typeof createCollectionSchema>;

/** Edit collection dialog: the same name and description rules as creating one. */
export const updateCollectionSchema = createCollectionSchema;

export type UpdateCollectionInput = z.input<typeof updateCollectionSchema>;
export type UpdateCollectionData = z.output<typeof updateCollectionSchema>;
