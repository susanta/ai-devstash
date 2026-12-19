import { describe, expect, it } from "vitest";

import { getPageHref, getPageList, getPageRange, getTotalPages, parsePageParam } from "@/lib/pagination";

describe("parsePageParam", () => {
  it.each([
    ["1", 1],
    ["3", 3],
    ["021", 21],
  ])("reads %j as page %i", (value, page) => {
    expect(parsePageParam(value)).toBe(page);
  });

  it.each([undefined, "", "0", "-2", "1.5", "abc", "2abc", " 2", "99999999999999999999"])(
    "falls back to page 1 for %j",
    (value) => {
      expect(parsePageParam(value)).toBe(1);
    },
  );

  it("uses the first value of a repeated param", () => {
    expect(parsePageParam(["4", "9"])).toBe(4);
    expect(parsePageParam([])).toBe(1);
  });
});

describe("getTotalPages", () => {
  it.each([
    [0, 1],
    [1, 1],
    [21, 1],
    [22, 2],
    [63, 3],
    [64, 4],
  ])("fits %i rows into %i page(s) of 21", (totalCount, pages) => {
    expect(getTotalPages(totalCount, 21)).toBe(pages);
  });
});

describe("getPageRange", () => {
  it("skips the earlier pages and takes one page", () => {
    expect(getPageRange(1, 21)).toEqual({ skip: 0, take: 21 });
    expect(getPageRange(3, 21)).toEqual({ skip: 42, take: 21 });
  });
});

describe("getPageHref", () => {
  it("leaves page 1 as the plain list URL", () => {
    expect(getPageHref("/items/snippets", 1)).toBe("/items/snippets");
  });

  it("adds the page to the query string after page 1", () => {
    expect(getPageHref("/collections", 4)).toBe("/collections?page=4");
  });
});

describe("getPageList", () => {
  it.each([
    [1, 1, [1]],
    [1, 2, [1, 2]],
    [2, 2, [1, 2]],
    [3, 5, [1, 2, 3, 4, 5]],
    [4, 7, [1, 2, 3, 4, 5, 6, 7]],
    [1, 5, [1, 2, "ellipsis", 5]],
    [5, 5, [1, "ellipsis", 4, 5]],
    [6, 12, [1, "ellipsis", 5, 6, 7, "ellipsis", 12]],
    [1, 12, [1, 2, "ellipsis", 12]],
    [12, 12, [1, "ellipsis", 11, 12]],
    [3, 12, [1, 2, 3, 4, "ellipsis", 12]],
  ])("page %i of %i shows %j", (current, total, expected) => {
    expect(getPageList(current, total)).toEqual(expected);
  });

  it("never repeats a page or puts a gap where only one page is missing", () => {
    for (let total = 1; total <= 15; total++) {
      for (let current = 1; current <= total; current++) {
        const pages = getPageList(current, total).filter((entry) => entry !== "ellipsis");
        expect(new Set(pages).size).toBe(pages.length);
        expect(pages).toContain(current);
        expect(pages[0]).toBe(1);
        expect(pages.at(-1)).toBe(total);
      }
    }
  });
});
