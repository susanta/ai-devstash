import { describe, expect, it } from "vitest";

import { pluralize } from "@/lib/format";

describe("pluralize", () => {
  it("uses the singular for exactly one", () => {
    expect(pluralize(1, "item")).toBe("1 item");
  });

  it("adds an s for zero and many", () => {
    expect(pluralize(0, "item")).toBe("0 items");
    expect(pluralize(3, "collection")).toBe("3 collections");
  });

  it("takes an irregular plural", () => {
    expect(pluralize(2, "entry", "entries")).toBe("2 entries");
  });
});
