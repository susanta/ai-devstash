import { describe, expect, it } from "vitest";
import { z } from "zod";

import { INVALID_INPUT_ERROR, invalidInputResult, isNonEmptyId } from "@/lib/actions/results";

describe("isNonEmptyId", () => {
  it("accepts a non-empty string", () => {
    expect(isNonEmptyId("item-1")).toBe(true);
  });

  it("refuses empty strings and non-strings", () => {
    for (const value of ["", undefined, null, 42, {}]) {
      expect(isNonEmptyId(value)).toBe(false);
    }
  });
});

describe("invalidInputResult", () => {
  it("returns the invalid input error with per-field messages", () => {
    const schema = z.object({ name: z.string().min(1, "Name is required"), age: z.number() });
    const parsed = schema.safeParse({ name: "", age: 3 });
    if (parsed.success) throw new Error("expected a parse failure");

    expect(invalidInputResult(parsed.error)).toEqual({
      success: false,
      error: INVALID_INPUT_ERROR,
      fieldErrors: { name: ["Name is required"] },
    });
  });
});
