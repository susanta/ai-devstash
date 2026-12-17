import { describe, expect, it } from "vitest";
import {
  getItemTypeFields,
  getItemTypeHref,
  getItemTypeLabel,
  getItemTypeNameFromSlug,
  getSystemTypeOrder,
  isCreatableItemType,
} from "@/lib/constants/item-types";

describe("isCreatableItemType", () => {
  it("accepts the five creatable system types", () => {
    for (const typeName of ["snippet", "prompt", "command", "note", "link"]) {
      expect(isCreatableItemType(typeName)).toBe(true);
    }
  });

  it("rejects upload types and unknown or custom types", () => {
    expect(isCreatableItemType("file")).toBe(false);
    expect(isCreatableItemType("image")).toBe(false);
    expect(isCreatableItemType("recipe")).toBe(false);
    expect(isCreatableItemType("")).toBe(false);
  });
});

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

describe("getItemTypeFields", () => {
  it.each([
    ["snippet", { content: true, language: true, url: false }],
    ["prompt", { content: true, language: false, url: false }],
    ["command", { content: true, language: true, url: false }],
    ["note", { content: true, language: false, url: false }],
    ["link", { content: false, language: false, url: true }],
    ["file", { content: false, language: false, url: false }],
    ["image", { content: false, language: false, url: false }],
    ["custom", { content: false, language: false, url: false }],
  ])("returns the editable fields for %s", (typeName, expected) => {
    expect(getItemTypeFields(typeName)).toEqual(expected);
  });
});

describe("getSystemTypeOrder", () => {
  it("orders system types and puts unknown types last", () => {
    expect(getSystemTypeOrder("snippet")).toBe(0);
    expect(getSystemTypeOrder("link")).toBe(6);
    expect(getSystemTypeOrder("custom")).toBe(7);
  });
});
