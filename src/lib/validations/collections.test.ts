import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  COLLECTION_DESCRIPTION_MAX_LENGTH,
  COLLECTION_NAME_MAX_LENGTH,
  createCollectionSchema,
  updateCollectionSchema,
} from "@/lib/validations/collections";

function errorsOf(input: unknown) {
  const result = createCollectionSchema.safeParse(input);
  return result.success ? {} : z.flattenError(result.error).fieldErrors;
}

describe("createCollectionSchema", () => {
  it("trims the name and description", () => {
    expect(createCollectionSchema.parse({ name: "  React Patterns ", description: "  Hooks  " })).toEqual({
      name: "React Patterns",
      description: "Hooks",
    });
  });

  it.each([undefined, null, "", "   "])("turns a missing or blank description (%j) into null", (description) => {
    expect(createCollectionSchema.parse({ name: "Notes", description }).description).toBeNull();
  });

  it.each([undefined, "", "   "])("requires a name (%j)", (name) => {
    expect(errorsOf({ name })).toEqual({ name: ["Name is required"] });
  });

  it("limits the name length", () => {
    expect(createCollectionSchema.safeParse({ name: "a".repeat(COLLECTION_NAME_MAX_LENGTH) }).success).toBe(true);
    expect(errorsOf({ name: "a".repeat(COLLECTION_NAME_MAX_LENGTH + 1) })).toEqual({
      name: [`Name must be at most ${COLLECTION_NAME_MAX_LENGTH} characters`],
    });
  });

  it("limits the description length", () => {
    expect(errorsOf({ name: "Notes", description: "a".repeat(COLLECTION_DESCRIPTION_MAX_LENGTH + 1) })).toEqual({
      description: [`Description must be at most ${COLLECTION_DESCRIPTION_MAX_LENGTH} characters`],
    });
  });
});

describe("updateCollectionSchema", () => {
  it("applies the same rules as creating a collection", () => {
    expect(updateCollectionSchema.parse({ name: " Hooks ", description: "  " })).toEqual({
      name: "Hooks",
      description: null,
    });
    expect(updateCollectionSchema.safeParse({ name: "  " }).success).toBe(false);
  });
});
