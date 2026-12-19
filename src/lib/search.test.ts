import { describe, expect, it } from "vitest";

import { isApplePlatform, searchFilter } from "@/lib/search";

describe("searchFilter", () => {
  it("never matches the item's unique value", () => {
    expect(searchFilter("item:cl9xyz", "cl9xyz", ["useDebounce hook"])).toBe(0);
  });

  it("matches whole or partial words in the title, ignoring case", () => {
    expect(searchFilter("item:1", "Docker", ["Docker documentation"])).toBeGreaterThan(0);
    expect(searchFilter("item:1", "dock", ["Docker documentation"])).toBeGreaterThan(0);
  });

  it("doesn't match letters scattered through the text", () => {
    // "npm" appears in order across "Material Design 3" but isn't in it.
    expect(searchFilter("item:1", "npm", ["Material Design 3", "link", "https://m3.material.io"])).toBe(0);
    expect(searchFilter("item:1", "react", ["Refactoring assistant", "prompt", "Refactor this code"])).toBe(0);
  });

  it("needs every word to appear, in any order and any field", () => {
    const keywords = ["Remove stopped containers", "command", "docker image prune -a"];

    expect(searchFilter("item:1", "docker containers", keywords)).toBeGreaterThan(0);
    expect(searchFilter("item:1", "docker volumes", keywords)).toBe(0);
  });

  it("finds results by type or preview, ranked below title matches", () => {
    const byTitle = searchFilter("item:1", "docker", ["Docker cleanup", "command", "docker system prune"]);
    const byPreview = searchFilter("item:2", "docker", ["Free disk space", "command", "docker system prune"]);
    const byType = searchFilter("item:3", "snippet", ["useDebounce hook", "snippet", ""]);

    expect(byPreview).toBeGreaterThan(0);
    expect(byType).toBeGreaterThan(0);
    expect(byTitle).toBeGreaterThan(byPreview);
  });

  it("ranks closer title matches higher", () => {
    const exact = searchFilter("item:1", "react", ["React"]);
    const prefix = searchFilter("item:2", "react", ["React Patterns"]);
    const inside = searchFilter("item:3", "react", ["Intro to React"]);

    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(inside);
  });

  it("ranks preview matches higher when more of the words are in the title", () => {
    const preview = "docker cleanup script";
    const oneWordInTitle = searchFilter("item:1", "docker cleanup", ["Weekly cleanup", "command", preview]);
    const noWordsInTitle = searchFilter("item:2", "docker cleanup", ["Free disk space", "command", preview]);

    expect(noWordsInTitle).toBeGreaterThan(0);
    expect(oneWordInTitle).toBeGreaterThan(noWordsInTitle);
  });

  it("only matches the name when there are no secondary keywords", () => {
    expect(searchFilter("collection:1", "react", ["React Patterns"])).toBeGreaterThan(0);
    expect(searchFilter("collection:1", "python", ["React Patterns"])).toBe(0);
  });

  it("shows everything for a blank search", () => {
    expect(searchFilter("item:1", "   ", ["React Patterns"])).toBe(1);
  });

  it("handles missing keywords", () => {
    expect(searchFilter("item:1", "react")).toBe(0);
  });
});

describe("isApplePlatform", () => {
  it.each(["MacIntel", "macOS", "iPhone", "iPad"])("is true for %s", (platform) => {
    expect(isApplePlatform(platform)).toBe(true);
  });

  it.each(["Win32", "Windows", "Linux x86_64", "Android", "", undefined])("is false for %j", (platform) => {
    expect(isApplePlatform(platform)).toBe(false);
  });
});
