import { describe, expect, it } from "vitest";

import { getItemDownloadUrl } from "@/lib/item-files";

describe("getItemDownloadUrl", () => {
  it("returns the download route for an item", () => {
    expect(getItemDownloadUrl("abc123")).toBe("/api/items/abc123/download");
  });

  it("adds inline=1 when inline is requested", () => {
    expect(getItemDownloadUrl("abc123", true)).toBe("/api/items/abc123/download?inline=1");
  });

  it("encodes the item id", () => {
    expect(getItemDownloadUrl("a/b?c")).toBe("/api/items/a%2Fb%3Fc/download");
  });
});
