import { describe, expect, it } from "vitest";
import {
  getItemTypeFields,
  getItemTypeHref,
  getItemTypeLabel,
  getItemTypeNameFromSlug,
  getSystemTypeOrder,
  isCreatableItemType,
  isProItemType,
} from "@/lib/constants/item-types";

describe("isCreatableItemType", () => {
  it("accepts all seven system types, including the upload types", () => {
    for (const typeName of ["snippet", "prompt", "command", "note", "link", "file", "image"]) {
      expect(isCreatableItemType(typeName)).toBe(true);
    }
  });

  it("rejects unknown or custom types", () => {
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
    ["snippet", { content: true, language: true, url: false, file: false }],
    ["prompt", { content: true, language: false, url: false, file: false }],
    ["command", { content: true, language: true, url: false, file: false }],
    ["note", { content: true, language: false, url: false, file: false }],
    ["link", { content: false, language: false, url: true, file: false }],
    ["file", { content: false, language: false, url: false, file: true }],
    ["image", { content: false, language: false, url: false, file: true }],
    ["custom", { content: false, language: false, url: false, file: false }],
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

describe("isProItemType", () => {
  it.each(["file", "image"])("is true for %s", (typeName) => {
    expect(isProItemType(typeName)).toBe(true);
  });

  it.each(["snippet", "prompt", "command", "note", "link", "recipe", "", "files"])("is false for %j", (typeName) => {
    expect(isProItemType(typeName)).toBe(false);
  });
});
