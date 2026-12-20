import { describe, expect, it } from "vitest";

import {
  DEFAULT_FAVORITES_SORT,
  getFavoritesSortHref,
  parseFavoritesSort,
  sortByName,
  sortByNewest,
  sortFavoriteCollections,
  sortFavoriteItems,
} from "@/lib/favorites-sort";

function item(id: string, title: string, updatedAt: string) {
  return { id, title, updatedAt: new Date(updatedAt) };
}

function collection(id: string, name: string, updatedAt: string) {
  return { id, name, updatedAt: new Date(updatedAt) };
}

const ITEMS = [
  item("a", "banana", "2026-01-02T00:00:00Z"),
  item("b", "Apple", "2026-03-01T00:00:00Z"),
  item("c", "cherry", "2026-02-01T00:00:00Z"),
];

describe("parseFavoritesSort", () => {
  it.each(["type", "name", "date"] as const)("accepts %s", (sort) => {
    expect(parseFavoritesSort(sort)).toBe(sort);
  });

  it.each([undefined, null, "", "Name", "size", "__proto__"])("falls back to the default for %s", (value) => {
    expect(parseFavoritesSort(value)).toBe(DEFAULT_FAVORITES_SORT);
  });

  it("uses the first value of a repeated param", () => {
    expect(parseFavoritesSort(["date", "name"])).toBe("date");
    expect(parseFavoritesSort(["bogus", "name"])).toBe(DEFAULT_FAVORITES_SORT);
  });

  it("defaults to the grouped type view", () => {
    expect(DEFAULT_FAVORITES_SORT).toBe("type");
  });
});

describe("getFavoritesSortHref", () => {
  it("keeps the default sort on the plain path", () => {
    expect(getFavoritesSortHref("/favorites", "type")).toBe("/favorites");
  });

  it("adds the sort param for other sorts", () => {
    expect(getFavoritesSortHref("/favorites", "name")).toBe("/favorites?sort=name");
    expect(getFavoritesSortHref("/favorites", "date")).toBe("/favorites?sort=date");
  });
});

describe("sortByName", () => {
  it("sorts A–Z ignoring case", () => {
    expect(sortByName(ITEMS, (row) => row.title).map((row) => row.id)).toEqual(["b", "a", "c"]);
  });

  it("puts numbers in natural order", () => {
    const rows = [item("x", "Item 10", "2026-01-01"), item("y", "Item 2", "2026-01-01")];
    expect(sortByName(rows, (row) => row.title).map((row) => row.id)).toEqual(["y", "x"]);
  });

  it("breaks ties between equal names by id", () => {
    const rows = [item("z", "same", "2026-01-01"), item("m", "Same", "2026-01-01")];
    expect(sortByName(rows, (row) => row.title).map((row) => row.id)).toEqual(["m", "z"]);
  });

  it("does not change the input array", () => {
    const rows = [...ITEMS];
    sortByName(rows, (row) => row.title);
    expect(rows).toEqual(ITEMS);
  });
});

describe("sortByNewest", () => {
  it("sorts most recently edited first", () => {
    expect(sortByNewest(ITEMS).map((row) => row.id)).toEqual(["b", "c", "a"]);
  });

  it("breaks ties between equal dates by id", () => {
    const rows = [item("z", "one", "2026-01-01"), item("m", "two", "2026-01-01")];
    expect(sortByNewest(rows).map((row) => row.id)).toEqual(["m", "z"]);
  });
});

describe("sortFavoriteItems", () => {
  it("sorts by title for name and most recently edited first for date", () => {
    expect(sortFavoriteItems(ITEMS, "name").map((row) => row.id)).toEqual(["b", "a", "c"]);
    expect(sortFavoriteItems(ITEMS, "date").map((row) => row.id)).toEqual(["b", "c", "a"]);
  });

  it("keeps the loaded order for type, as a copy", () => {
    const sorted = sortFavoriteItems(ITEMS, "type");
    expect(sorted).toEqual(ITEMS);
    expect(sorted).not.toBe(ITEMS);
  });
});

describe("sortFavoriteCollections", () => {
  const COLLECTIONS = [
    collection("1", "zeta", "2026-03-01T00:00:00Z"),
    collection("2", "Alpha", "2026-01-01T00:00:00Z"),
  ];

  it("sorts by name for name and type", () => {
    expect(sortFavoriteCollections(COLLECTIONS, "name").map((c) => c.id)).toEqual(["2", "1"]);
    expect(sortFavoriteCollections(COLLECTIONS, "type").map((c) => c.id)).toEqual(["2", "1"]);
  });

  it("sorts most recently edited first for date", () => {
    expect(sortFavoriteCollections(COLLECTIONS, "date").map((c) => c.id)).toEqual(["1", "2"]);
  });
});
