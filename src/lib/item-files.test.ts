import { describe, expect, it } from "vitest";

import { getFileIconKind, getItemDownloadUrl } from "@/lib/item-files";

describe("getFileIconKind", () => {
  it.each([
    ["report.pdf", "text"],
    ["notes.txt", "text"],
    ["README.md", "text"],
    ["package.json", "json"],
    ["pom.xml", "code"],
    ["config.yaml", "code"],
    ["ci.yml", "code"],
    ["pyproject.toml", "config"],
    ["settings.ini", "config"],
    ["data.csv", "spreadsheet"],
  ])("maps %s to %s", (fileName, kind) => {
    expect(getFileIconKind(fileName)).toBe(kind);
  });

  it("ignores the extension's case", () => {
    expect(getFileIconKind("DATA.CSV")).toBe("spreadsheet");
  });

  it("falls back to file for unknown, missing or empty names", () => {
    expect(getFileIconKind("archive.zip")).toBe("file");
    expect(getFileIconKind("Makefile")).toBe("file");
    expect(getFileIconKind(".env")).toBe("file");
    expect(getFileIconKind(null)).toBe("file");
  });
});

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
