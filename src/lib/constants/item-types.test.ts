import { describe, expect, it } from "vitest";
import {
  getItemTypeHref,
  getItemTypeLabel,
  getItemTypeNameFromSlug,
  getSystemTypeOrder,
} from "@/lib/constants/item-types";

describe("item type slugs", () => {
  it("builds the plural route for a type", () => {
    expect(getItemTypeHref("snippet")).toBe("/items/snippets");
  });

  it("reverses a slug back to the type name", () => {
    expect(getItemTypeNameFromSlug("snippets")).toBe("snippet");
  });

  it.each(["snippet", "s", ""])("rejects %j as a slug", (slug) => {
    expect(getItemTypeNameFromSlug(slug)).toBeNull();
  });

  it("round-trips every system type", () => {
    for (const name of ["snippet", "prompt", "command", "note", "file", "image", "link"]) {
      const slug = getItemTypeHref(name).replace("/items/", "");
      expect(getItemTypeNameFromSlug(slug)).toBe(name);
    }
  });
});

describe("getItemTypeLabel", () => {
  it("capitalizes and pluralizes", () => {
    expect(getItemTypeLabel("note")).toBe("Notes");
  });
});

describe("getSystemTypeOrder", () => {
  it("orders system types and puts unknown types last", () => {
    expect(getSystemTypeOrder("snippet")).toBe(0);
    expect(getSystemTypeOrder("link")).toBe(6);
    expect(getSystemTypeOrder("custom")).toBe(7);
  });
});
