import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    collection: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      count: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
    },
    $queryRaw: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import {
  areCollectionsOwnedBy,
  createCollection,
  deleteCollection,
  getCollectionDetail,
  getCollectionOptions,
  getCollections,
  getCollectionsPage,
  getCollectionTypeNames,
  getFavoriteCollections,
  getRecentCollections,
  getSidebarCollections,
  setCollectionFavorite,
  updateCollection,
} from "@/lib/db/collections";

function collectionRow(id: string, itemCount: number, isFavorite = false) {
  return { id, name: `Collection ${id}`, description: null, isFavorite, _count: { items: itemCount } };
}

describe("getCollectionTypeNames", () => {
  it("skips the database when there are no collections", async () => {
    expect(await getCollectionTypeNames([])).toEqual(new Map());
    expect(mocks.prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it("groups the database's ranked rows by collection, keeping their order", async () => {
    mocks.prisma.$queryRaw.mockResolvedValue([
      { collectionId: "col-1", typeName: "snippet", count: 3 },
      { collectionId: "col-2", typeName: "link", count: 2 },
      { collectionId: "col-1", typeName: "note", count: 1 },
    ]);

    const typeNames = await getCollectionTypeNames(["col-1", "col-2"]);

    expect(mocks.prisma.$queryRaw.mock.calls[0][1]).toEqual(["col-1", "col-2"]);
    expect(typeNames).toEqual(
      new Map([
        ["col-1", ["snippet", "note"]],
        ["col-2", ["link"]],
      ]),
    );
  });
});

describe("getRecentCollections", () => {
  it("counts items without loading them and takes the dominant type from the ranking", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([collectionRow("col-1", 4), collectionRow("col-2", 0)]);
    mocks.prisma.$queryRaw.mockResolvedValue([
      { collectionId: "col-1", typeName: "command", count: 3 },
      { collectionId: "col-1", typeName: "snippet", count: 1 },
    ]);

    const collections = await getRecentCollections("user-1", 6);

    const { where, select } = mocks.prisma.collection.findMany.mock.calls[0][0];
    expect(where).toEqual({ userId: "user-1" });
    expect(select).not.toHaveProperty("items");
    expect(collections).toEqual([
      {
        id: "col-1",
        name: "Collection col-1",
        description: null,
        isFavorite: false,
        itemCount: 4,
        typeNames: ["command", "snippet"],
        dominantType: "command",
      },
      {
        id: "col-2",
        name: "Collection col-2",
        description: null,
        isFavorite: false,
        itemCount: 0,
        typeNames: [],
        dominantType: null,
      },
    ]);
  });
});

describe("getSidebarCollections", () => {
  it("looks up the types of favorites and recents in one query and splits them back", async () => {
    mocks.prisma.collection.findMany
      .mockResolvedValueOnce([collectionRow("fav-1", 2, true)])
      .mockResolvedValueOnce([collectionRow("rec-1", 1), collectionRow("rec-2", 3)]);
    mocks.prisma.$queryRaw.mockResolvedValue([
      { collectionId: "fav-1", typeName: "prompt", count: 2 },
      { collectionId: "rec-2", typeName: "link", count: 3 },
    ]);

    const { favorites, recents } = await getSidebarCollections("user-1", 10, 5);

    expect(mocks.prisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(mocks.prisma.$queryRaw.mock.calls[0][1]).toEqual(["fav-1", "rec-1", "rec-2"]);
    expect(favorites.map((c) => [c.id, c.itemCount, c.dominantType])).toEqual([["fav-1", 2, "prompt"]]);
    expect(recents.map((c) => [c.id, c.itemCount, c.dominantType])).toEqual([
      ["rec-1", 1, null],
      ["rec-2", 3, "link"],
    ]);
  });
});

describe("createCollection", () => {
  it("creates the collection for the user and returns an empty summary", async () => {
    mocks.prisma.collection.create.mockResolvedValue({
      id: "col-new",
      name: "React Patterns",
      description: null,
      isFavorite: false,
    });

    const collection = await createCollection("user-1", { name: "React Patterns", description: null });

    expect(mocks.prisma.collection.create).toHaveBeenCalledWith({
      data: { name: "React Patterns", description: null, userId: "user-1" },
      select: { id: true, name: true, description: true, isFavorite: true },
    });
    expect(collection).toEqual({
      id: "col-new",
      name: "React Patterns",
      description: null,
      isFavorite: false,
      itemCount: 0,
      typeNames: [],
      dominantType: null,
    });
  });

  it("lets database errors reach the caller", async () => {
    mocks.prisma.collection.create.mockRejectedValue(new Error("connection lost"));

    await expect(createCollection("user-1", { name: "Notes", description: null })).rejects.toThrow(
      "connection lost",
    );
  });
});
describe("getCollectionOptions", () => {
  it("returns only the user's collections, id and name, sorted by name", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([{ id: "col-1", name: "React Patterns" }]);

    expect(await getCollectionOptions("user-1")).toEqual([{ id: "col-1", name: "React Patterns" }]);
    expect(mocks.prisma.collection.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: { id: true, name: true },
    });
  });
});

describe("areCollectionsOwnedBy", () => {
  it("skips the database for an empty list", async () => {
    expect(await areCollectionsOwnedBy("user-1", [])).toBe(true);
    expect(mocks.prisma.collection.count).not.toHaveBeenCalled();
  });

  it("counts only the user's collections among the ids", async () => {
    mocks.prisma.collection.count.mockResolvedValue(2);

    expect(await areCollectionsOwnedBy("user-1", ["col-1", "col-2"])).toBe(true);
    expect(mocks.prisma.collection.count).toHaveBeenCalledWith({
      where: { userId: "user-1", id: { in: ["col-1", "col-2"] } },
    });
  });

  it("is false when any id is missing or someone else's", async () => {
    mocks.prisma.collection.count.mockResolvedValue(1);

    expect(await areCollectionsOwnedBy("user-1", ["col-1", "other-users-col"])).toBe(false);
  });
});

describe("getCollections", () => {
  it("lists only the user's collections, favorites first, then by name", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([]);

    await getCollections("user-1");

    expect(mocks.prisma.collection.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        orderBy: [{ isFavorite: "desc" }, { name: "asc" }, { id: "asc" }],
      }),
    );
  });

  it("returns summaries with item counts and most-used types", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([collectionRow("col-1", 3, true), collectionRow("col-2", 0)]);
    mocks.prisma.$queryRaw.mockResolvedValue([{ collectionId: "col-1", typeName: "snippet", count: 3 }]);

    const collections = await getCollections("user-1");

    expect(collections).toEqual([
      {
        id: "col-1",
        name: "Collection col-1",
        description: null,
        isFavorite: true,
        itemCount: 3,
        typeNames: ["snippet"],
        dominantType: "snippet",
      },
      {
        id: "col-2",
        name: "Collection col-2",
        description: null,
        isFavorite: false,
        itemCount: 0,
        typeNames: [],
        dominantType: null,
      },
    ]);
  });

  it("skips the type query when the user has no collections", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([]);

    expect(await getCollections("user-1")).toEqual([]);
    expect(mocks.prisma.$queryRaw).not.toHaveBeenCalled();
  });
});

describe("getCollectionsPage", () => {
  it("loads only the requested page in the /collections order and counts all the user's collections", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([collectionRow("col-22", 2)]);
    mocks.prisma.collection.count.mockResolvedValue(25);
    mocks.prisma.$queryRaw.mockResolvedValue([{ collectionId: "col-22", typeName: "note", count: 2 }]);

    const { rows, totalCount } = await getCollectionsPage("user-1", { skip: 21, take: 21 });

    expect(mocks.prisma.collection.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1" },
        orderBy: [{ isFavorite: "desc" }, { name: "asc" }, { id: "asc" }],
        skip: 21,
        take: 21,
      }),
    );
    expect(mocks.prisma.collection.count).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(rows.map((c) => [c.id, c.itemCount, c.dominantType])).toEqual([["col-22", 2, "note"]]);
    expect(totalCount).toBe(25);
  });

  it("only looks up item types for the collections on the page", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([collectionRow("col-1", 1), collectionRow("col-2", 0)]);
    mocks.prisma.collection.count.mockResolvedValue(50);
    mocks.prisma.$queryRaw.mockResolvedValue([]);

    await getCollectionsPage("user-1", { skip: 0, take: 21 });

    expect(mocks.prisma.$queryRaw.mock.calls[0][1]).toEqual(["col-1", "col-2"]);
  });
});

describe("getCollectionDetail", () => {
  it("only looks up the collection among the user's own", async () => {
    const collection = { id: "col-1", name: "React Patterns", description: null, isFavorite: false };
    mocks.prisma.collection.findFirst.mockResolvedValue(collection);

    expect(await getCollectionDetail("user-1", "col-1")).toEqual(collection);
    expect(mocks.prisma.collection.findFirst).toHaveBeenCalledWith({
      where: { id: "col-1", userId: "user-1" },
      select: { id: true, name: true, description: true, isFavorite: true },
    });
  });

  it("returns null when the collection is missing or someone else's", async () => {
    mocks.prisma.collection.findFirst.mockResolvedValue(null);

    expect(await getCollectionDetail("user-1", "other-users-col")).toBeNull();
  });
});

describe("updateCollection", () => {
  const DATA = { name: "Hooks", description: null };

  it("only updates the collection among the user's own", async () => {
    mocks.prisma.collection.updateMany.mockResolvedValue({ count: 1 });

    expect(await updateCollection("user-1", "col-1", DATA)).toBe(true);
    expect(mocks.prisma.collection.updateMany).toHaveBeenCalledWith({
      where: { id: "col-1", userId: "user-1" },
      data: DATA,
    });
  });

  it("is false when the collection is missing or someone else's", async () => {
    mocks.prisma.collection.updateMany.mockResolvedValue({ count: 0 });

    expect(await updateCollection("user-1", "other-users-col", DATA)).toBe(false);
  });
});

describe("setCollectionFavorite", () => {
  it("only updates the favorite flag of the user's own collection", async () => {
    mocks.prisma.collection.updateMany.mockResolvedValue({ count: 1 });

    expect(await setCollectionFavorite("user-1", "col-1", true)).toBe(true);
    expect(mocks.prisma.collection.updateMany).toHaveBeenCalledWith({
      where: { id: "col-1", userId: "user-1" },
      data: { isFavorite: true },
    });
  });

  it("returns false when the collection is missing or not the user's", async () => {
    mocks.prisma.collection.updateMany.mockResolvedValue({ count: 0 });

    expect(await setCollectionFavorite("user-1", "someone-elses", false)).toBe(false);
  });
});

describe("deleteCollection", () => {
  it("only deletes the collection among the user's own, leaving its items alone", async () => {
    mocks.prisma.collection.deleteMany.mockResolvedValue({ count: 1 });

    expect(await deleteCollection("user-1", "col-1")).toBe(true);
    expect(mocks.prisma.collection.deleteMany).toHaveBeenCalledWith({ where: { id: "col-1", userId: "user-1" } });
  });

  it("is false when the collection is missing or someone else's", async () => {
    mocks.prisma.collection.deleteMany.mockResolvedValue({ count: 0 });

    expect(await deleteCollection("user-1", "other-users-col")).toBe(false);
  });
});

describe("getFavoriteCollections", () => {
  it("lists all the user's favorite collections by name with item counts, dominant types and last edited dates", async () => {
    const updatedAt = new Date("2026-04-01T00:00:00.000Z");
    mocks.prisma.collection.findMany.mockResolvedValue([{ ...collectionRow("col-1", 3, true), updatedAt }]);
    mocks.prisma.$queryRaw.mockResolvedValue([{ collectionId: "col-1", typeName: "snippet", count: 3 }]);

    const collections = await getFavoriteCollections("user-1");

    expect(mocks.prisma.collection.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", isFavorite: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
      }),
    );
    expect(mocks.prisma.collection.findMany.mock.calls[0][0]).not.toHaveProperty("take");
    expect(mocks.prisma.collection.findMany.mock.calls[0][0].select).toHaveProperty("updatedAt", true);
    expect(collections.map((c) => [c.id, c.isFavorite, c.itemCount, c.dominantType, c.updatedAt])).toEqual([
      ["col-1", true, 3, "snippet", updatedAt],
    ]);
  });

  it("skips the type lookup when there are no favorite collections", async () => {
    mocks.prisma.collection.findMany.mockResolvedValue([]);

    expect(await getFavoriteCollections("user-1")).toEqual([]);
    expect(mocks.prisma.$queryRaw).not.toHaveBeenCalled();
  });
});
