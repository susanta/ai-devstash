import { describe, expect, it } from "vitest";

import { isNavLinkActive } from "@/lib/navigation";

describe("isNavLinkActive", () => {
  it("matches the link's own page, ignoring query strings, hashes and a trailing slash", () => {
    expect(isNavLinkActive("/dashboard", "/dashboard")).toBe(true);
    expect(isNavLinkActive("/items/snippets/", "/items/snippets")).toBe(true);
    expect(isNavLinkActive("/items/snippets?page=2", "/items/snippets")).toBe(true);
    expect(isNavLinkActive("/settings#billing", "/settings")).toBe(true);
  });

  it("doesn't match other pages or look-alike prefixes", () => {
    expect(isNavLinkActive("/items/snippets", "/items/prompts")).toBe(false);
    expect(isNavLinkActive("/collectionsx", "/collections", "prefix")).toBe(false);
    expect(isNavLinkActive("/", "/dashboard")).toBe(false);
  });

  it("matches sub-pages only with prefix matching", () => {
    expect(isNavLinkActive("/collections/abc", "/collections")).toBe(false);
    expect(isNavLinkActive("/collections/abc", "/collections", "prefix")).toBe(true);
  });

  it("is false without a pathname", () => {
    expect(isNavLinkActive(null, "/dashboard")).toBe(false);
  });
});
