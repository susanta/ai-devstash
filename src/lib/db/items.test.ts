import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const tx = { item: { update: vi.fn() }, itemCollection: { deleteMany: vi.fn(), createMany: vi.fn() } };
  return {
    tx,
    prisma: {
      item: {
        findFirst: vi.fn(),
        findMany: vi.fn(),
        count: vi.fn(),
        deleteMany: vi.fn(),
        create: vi.fn(),
        updateMany: vi.fn(),
      },
      itemType: { findFirst: vi.fn() },
      $queryRaw: vi.fn(),
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
    },
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import {
  PREVIEW_MAX_CHARS,
  SEARCH_PREVIEW_MAX_CHARS,
  createItem,
  deleteItem,
  getContentPreviews,
  getItemCopyText,
  getItemDetail,
  getItemFile,
  FAVORITE_ITEMS_LIMIT,
  getFavoriteItems,
  getItemsByCollection,
  getItemsByType,
  getOwnedItemTypeName,
  getRecentItems,
  getSearchItems,
  setItemFavorite,
  setItemPin,
  updateItem,
  updatePromptContent,
} from "@/lib/db/items";

const ITEM_ROW = {
  id: "item-1",
  title: "useDebounce hook",
  description: "Debounce a value",
  contentType: "TEXT",
  content: "export function useDebounce() {}",
  url: null,
  fileName: null,
  fileSize: null,
  language: "typescript",
  isFavorite: true,
  isPinned: false,
  createdAt: new Date("2026-02-12T10:00:00.000Z"),
  updatedAt: new Date("2026-03-01T08:30:00.000Z"),
  itemType: { name: "snippet" },
  tags: [{ name: "hooks" }, { name: "react" }],
  collections: [
    { collection: { id: "col-1", name: "React Patterns" } },
    { collection: { id: "col-2", name: "Interview Prep" } },
  ],
};

describe("getItemDetail", () => {
  beforeEach(() => {
    mocks.prisma.item.findFirst.mockResolvedValue(ITEM_ROW);
  });

  it("only looks up the item among the user's own items", async () => {
    await getItemDetail("user-1", "item-1");

    expect(mocks.prisma.item.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item-1", userId: "user-1" } }),
    );
  });

  it("returns null when the item is missing or belongs to someone else", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue(null);

    await expect(getItemDetail("user-1", "other-users-item")).resolves.toBeNull();
  });

  it("flattens relations and serializes dates for the drawer", async () => {
    await expect(getItemDetail("user-1", "item-1")).resolves.toEqual({
      id: "item-1",
      title: "useDebounce hook",
      description: "Debounce a value",
      contentType: "TEXT",
      content: "export function useDebounce() {}",
      url: null,
      fileName: null,
      fileSize: null,
      language: "typescript",
      isFavorite: true,
      isPinned: false,
      createdAt: "2026-02-12T10:00:00.000Z",
      updatedAt: "2026-03-01T08:30:00.000Z",
      typeName: "snippet",
      tags: ["hooks", "react"],
      collections: [
        { id: "col-1", name: "React Patterns" },
        { id: "col-2", name: "Interview Prep" },
      ],
    });
  });

  it("returns empty tags and collections when the item has none", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue({ ...ITEM_ROW, tags: [], collections: [] });

    const item = await getItemDetail("user-1", "item-1");

    expect(item?.tags).toEqual([]);
    expect(item?.collections).toEqual([]);
  });

  it("lets database errors reach the caller", async () => {
    mocks.prisma.item.findFirst.mockRejectedValue(new Error("connection lost"));

    await expect(getItemDetail("user-1", "item-1")).rejects.toThrow("connection lost");
  });
});

describe("getOwnedItemTypeName", () => {
  it("returns the type name of the user's own item", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue({ itemType: { name: "link" } });

    await expect(getOwnedItemTypeName("user-1", "item-1")).resolves.toBe("link");
    expect(mocks.prisma.item.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item-1", userId: "user-1" } }),
    );
  });

  it("returns null when the item is missing or not the user's", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue(null);

    await expect(getOwnedItemTypeName("user-1", "item-1")).resolves.toBeNull();
  });
});

describe("updateItem", () => {
  const UPDATE = {
    title: "New title",
    description: null,
    content: "new content",
    language: "typescript",
    tags: ["react", "testing"],
    collectionIds: ["col-1", "col-3"],
  };

  beforeEach(() => {
    mocks.tx.item.update.mockResolvedValue({ ...ITEM_ROW, title: "New title" });
  });

  it("removes collections no longer chosen and adds new ones, keeping existing links", async () => {
    await updateItem("user-1", "item-1", UPDATE);

    expect(mocks.tx.itemCollection.deleteMany).toHaveBeenCalledWith({
      where: { itemId: "item-1", collectionId: { notIn: ["col-1", "col-3"] } },
    });
    expect(mocks.tx.itemCollection.createMany).toHaveBeenCalledWith({
      data: [
        { itemId: "item-1", collectionId: "col-1" },
        { itemId: "item-1", collectionId: "col-3" },
      ],
      skipDuplicates: true,
    });
    expect(mocks.tx.item.update.mock.calls[1][0].data).not.toHaveProperty("collectionIds");
  });

  it("removes every collection link when none are chosen", async () => {
    await updateItem("user-1", "item-1", { ...UPDATE, collectionIds: [] });

    expect(mocks.tx.itemCollection.deleteMany).toHaveBeenCalledWith({
      where: { itemId: "item-1", collectionId: { notIn: [] } },
    });
    expect(mocks.tx.itemCollection.createMany).toHaveBeenCalledWith({ data: [], skipDuplicates: true });
  });

  it("changes no collection links when the item isn't the user's", async () => {
    mocks.tx.item.update.mockRejectedValueOnce(new Error("Record not found"));

    await expect(updateItem("user-1", "someone-elses-item", UPDATE)).rejects.toThrow("Record not found");
    expect(mocks.tx.itemCollection.deleteMany).not.toHaveBeenCalled();
    expect(mocks.tx.itemCollection.createMany).not.toHaveBeenCalled();
  });

  it("clears the old tags, then saves the fields and connects or creates the new tags", async () => {
    await updateItem("user-1", "item-1", UPDATE);

    const [clearCall, saveCall] = mocks.tx.item.update.mock.calls;
    expect(clearCall[0]).toEqual({
      where: { id: "item-1", userId: "user-1" },
      data: { tags: { set: [] } },
    });
    expect(saveCall[0]).toMatchObject({
      where: { id: "item-1", userId: "user-1" },
      data: {
        title: "New title",
        description: null,
        content: "new content",
        language: "typescript",
        tags: {
          connectOrCreate: [
            { where: { name: "react" }, create: { name: "react" } },
            { where: { name: "testing" }, create: { name: "testing" } },
          ],
        },
      },
    });
  });

  it("returns the updated item in the drawer's shape", async () => {
    const item = await updateItem("user-1", "item-1", UPDATE);

    expect(item.title).toBe("New title");
    expect(item.updatedAt).toBe("2026-03-01T08:30:00.000Z");
    expect(item.collections).toEqual([
      { id: "col-1", name: "React Patterns" },
      { id: "col-2", name: "Interview Prep" },
    ]);
  });

  it("lets errors (e.g. item not found) reach the caller", async () => {
    mocks.tx.item.update.mockRejectedValue(new Error("Record not found"));

    await expect(updateItem("user-1", "item-1", UPDATE)).rejects.toThrow("Record not found");
  });
});

describe("createItem", () => {
  const CREATE = {
    typeName: "snippet",
    title: "New title",
    description: null,
    content: "code",
    language: "ts",
    tags: ["react"],
    collectionIds: [],
  };

  beforeEach(() => {
    mocks.prisma.itemType.findFirst.mockResolvedValue({ id: "type-snippet" });
    mocks.prisma.item.create.mockResolvedValue({ ...ITEM_ROW, title: "New title" });
  });

  it("looks up the system type and creates a text item for the user with its tags", async () => {
    await createItem("user-1", CREATE);

    expect(mocks.prisma.itemType.findFirst).toHaveBeenCalledWith({
      where: { name: "snippet", isSystem: true, userId: null },
      select: { id: true },
    });
    expect(mocks.prisma.item.create.mock.calls[0][0]).toMatchObject({
      data: {
        title: "New title",
        description: null,
        content: "code",
        language: "ts",
        contentType: "TEXT",
        userId: "user-1",
        itemTypeId: "type-snippet",
        tags: { connectOrCreate: [{ where: { name: "react" }, create: { name: "react" } }] },
        collections: { create: [] },
      },
    });
  });

  it("adds the new item to the chosen collections in the same insert", async () => {
    await createItem("user-1", { ...CREATE, collectionIds: ["col-1", "col-2"] });

    const { data } = mocks.prisma.item.create.mock.calls[0][0];
    expect(data.collections).toEqual({ create: [{ collectionId: "col-1" }, { collectionId: "col-2" }] });
    expect(data).not.toHaveProperty("collectionIds");
  });

  it("stores links as URL content", async () => {
    await createItem("user-1", {
      typeName: "link",
      title: "Docs",
      description: null,
      url: "https://a.dev",
      tags: [],
      collectionIds: [],
    });

    expect(mocks.prisma.item.create.mock.calls[0][0].data).toMatchObject({
      contentType: "URL",
      url: "https://a.dev",
    });
  });

  it("stores uploads as FILE content with the R2 key in fileUrl", async () => {
    await createItem("user-1", {
      typeName: "image",
      title: "Logo",
      description: null,
      tags: [],
      collectionIds: [],
      file: { key: "uploads/user-1/abc.png", fileName: "logo.png", fileSize: 512 },
    });

    const { data } = mocks.prisma.item.create.mock.calls[0][0];
    expect(data).toMatchObject({
      contentType: "FILE",
      fileUrl: "uploads/user-1/abc.png",
      fileName: "logo.png",
      fileSize: 512,
    });
    expect(data).not.toHaveProperty("file");
  });

  it("returns the created item in the drawer's shape", async () => {
    const item = await createItem("user-1", CREATE);

    expect(item.title).toBe("New title");
    expect(item.updatedAt).toBe("2026-03-01T08:30:00.000Z");
  });

  it("throws without creating anything when the system type is missing", async () => {
    mocks.prisma.itemType.findFirst.mockResolvedValue(null);

    await expect(createItem("user-1", CREATE)).rejects.toThrow('System item type "snippet" not found');
    expect(mocks.prisma.item.create).not.toHaveBeenCalled();
  });
});

describe("deleteItem", () => {
  beforeEach(() => {
    mocks.prisma.item.findFirst.mockResolvedValue({ fileUrl: null });
    mocks.prisma.item.deleteMany.mockResolvedValue({ count: 1 });
  });

  it("deletes only the user's own item and reports success", async () => {
    const result = await deleteItem("user-1", "item-1");

    expect(mocks.prisma.item.findFirst).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1" },
      select: { fileUrl: true },
    });
    expect(mocks.prisma.item.deleteMany).toHaveBeenCalledWith({ where: { id: "item-1", userId: "user-1" } });
    expect(result).toEqual({ deleted: true, fileKey: null });
  });

  it("returns the item's R2 key so the caller can remove the file", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue({ fileUrl: "uploads/user-1/abc.pdf" });

    expect(await deleteItem("user-1", "item-1")).toEqual({ deleted: true, fileKey: "uploads/user-1/abc.pdf" });
  });

  it("reports nothing deleted when the item is missing or not theirs", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue(null);

    expect(await deleteItem("user-1", "someone-elses-item")).toEqual({ deleted: false, fileKey: null });
    expect(mocks.prisma.item.deleteMany).not.toHaveBeenCalled();
  });

  it("gives no file key when another request deleted the item first", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue({ fileUrl: "uploads/user-1/abc.pdf" });
    mocks.prisma.item.deleteMany.mockResolvedValue({ count: 0 });

    expect(await deleteItem("user-1", "item-1")).toEqual({ deleted: false, fileKey: null });
  });

  it("lets database errors reach the caller", async () => {
    mocks.prisma.item.deleteMany.mockRejectedValue(new Error("connection lost"));

    await expect(deleteItem("user-1", "item-1")).rejects.toThrow("connection lost");
  });
});

describe("setItemFavorite", () => {
  it("only updates the favorite flag of the user's own item", async () => {
    mocks.prisma.item.updateMany.mockResolvedValue({ count: 1 });

    expect(await setItemFavorite("user-1", "item-1", true)).toBe(true);
    expect(mocks.prisma.item.updateMany).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1" },
      data: { isFavorite: true },
    });
  });

  it("returns false when the item is missing or not the user's", async () => {
    mocks.prisma.item.updateMany.mockResolvedValue({ count: 0 });

    expect(await setItemFavorite("user-1", "someone-elses-item", false)).toBe(false);
  });
});

describe("setItemPin", () => {
  it("only updates the pinned flag of the user's own item", async () => {
    mocks.prisma.item.updateMany.mockResolvedValue({ count: 1 });

    expect(await setItemPin("user-1", "item-1", true)).toBe(true);
    expect(mocks.prisma.item.updateMany).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1" },
      data: { isPinned: true },
    });
  });

  it("returns false when the item is missing or not the user's", async () => {
    mocks.prisma.item.updateMany.mockResolvedValue({ count: 0 });

    expect(await setItemPin("user-1", "someone-elses-item", false)).toBe(false);
  });
});

describe("getRecentItems", () => {
  it("lists the user's newest items without pinned ones", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([]);

    expect(await getRecentItems("user-1", 10)).toEqual([]);
    expect(mocks.prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-1", isPinned: false }, take: 10 }),
    );
  });
});

describe("updatePromptContent", () => {
  it("updates only the content of the user's own prompt item and returns it", async () => {
    mocks.prisma.item.updateMany.mockResolvedValue({ count: 1 });
    mocks.prisma.item.findFirst.mockResolvedValue(ITEM_ROW);

    const result = await updatePromptContent("user-1", "item-1", "You are a reviewer.");

    expect(mocks.prisma.item.updateMany).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1", itemType: { name: "prompt" } },
      data: { content: "You are a reviewer." },
    });
    expect(mocks.prisma.item.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item-1", userId: "user-1" } }),
    );
    expect(result).toMatchObject({ id: "item-1" });
  });

  it("returns null without reading when nothing matched (missing, not theirs or not a prompt)", async () => {
    mocks.prisma.item.updateMany.mockResolvedValue({ count: 0 });

    expect(await updatePromptContent("user-1", "snippet-1", "x")).toBeNull();
    expect(mocks.prisma.item.findFirst).not.toHaveBeenCalled();
  });
});

describe("getContentPreviews", () => {
  it("skips the database when there are no items", async () => {
    expect(await getContentPreviews([])).toEqual(new Map());
    expect(mocks.prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it("cuts content to the preview length in SQL and maps it by item id", async () => {
    mocks.prisma.$queryRaw.mockResolvedValue([{ id: "item-1", preview: "const a = 1;" }]);

    const previews = await getContentPreviews(["item-1", "item-2"]);

    const [, maxChars, ids] = mocks.prisma.$queryRaw.mock.calls[0];
    expect(maxChars).toBe(PREVIEW_MAX_CHARS);
    expect(ids).toEqual(["item-1", "item-2"]);
    expect(previews).toEqual(new Map([["item-1", "const a = 1;"]]));
  });

  it("cuts to a custom length when given one", async () => {
    mocks.prisma.$queryRaw.mockResolvedValue([]);

    await getContentPreviews(["item-1"], 120);

    expect(mocks.prisma.$queryRaw.mock.calls[0][1]).toBe(120);
  });
});

describe("getSearchItems", () => {
  it("lists only the user's items, newest first, without loading full content", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([]);

    expect(await getSearchItems("user-1")).toEqual([]);

    const { where, orderBy, select } = mocks.prisma.item.findMany.mock.calls[0][0];
    expect(where).toEqual({ userId: "user-1" });
    expect(orderBy).toEqual([{ updatedAt: "desc" }, { id: "desc" }]);
    expect(select).not.toHaveProperty("content");
    expect(mocks.prisma.$queryRaw).not.toHaveBeenCalled();
  });

  it("previews short content, then the URL, then the file name", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([
      { id: "item-1", title: "useDebounce", url: null, fileName: null, itemType: { name: "snippet" } },
      { id: "item-2", title: "Next.js docs", url: "https://nextjs.org", fileName: null, itemType: { name: "link" } },
      { id: "item-3", title: "Resume", url: null, fileName: "resume.pdf", itemType: { name: "file" } },
      { id: "item-4", title: "Empty note", url: null, fileName: null, itemType: { name: "note" } },
    ]);
    mocks.prisma.$queryRaw.mockResolvedValue([{ id: "item-1", preview: "export function useDebounce" }]);

    const items = await getSearchItems("user-1");

    const [, maxChars, ids] = mocks.prisma.$queryRaw.mock.calls[0];
    expect(maxChars).toBe(SEARCH_PREVIEW_MAX_CHARS);
    expect(ids).toEqual(["item-1", "item-2", "item-3", "item-4"]);
    expect(items).toEqual([
      { id: "item-1", title: "useDebounce", typeName: "snippet", preview: "export function useDebounce" },
      { id: "item-2", title: "Next.js docs", typeName: "link", preview: "https://nextjs.org" },
      { id: "item-3", title: "Resume", typeName: "file", preview: "resume.pdf" },
      { id: "item-4", title: "Empty note", typeName: "note", preview: null },
    ]);
  });
});

describe("getItemsByType", () => {
  const LIST_ROW = {
    id: "item-1",
    title: "useDebounce hook",
    description: null,
    url: null,
    fileName: null,
    fileSize: null,
    isFavorite: false,
    isPinned: false,
    createdAt: new Date("2026-02-12T10:00:00.000Z"),
    updatedAt: new Date("2026-03-01T08:30:00.000Z"),
    itemType: { name: "snippet" },
    tags: [{ name: "react" }],
  };

  const RANGE = { skip: 0, take: 21 };

  it("never selects full content for the list", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([]);
    mocks.prisma.item.count.mockResolvedValue(0);

    await getItemsByType("user-1", "type-snippet", RANGE);

    const { where, select } = mocks.prisma.item.findMany.mock.calls[0][0];
    expect(where).toEqual({ userId: "user-1", itemTypeId: "type-snippet" });
    expect(select).not.toHaveProperty("content");
  });

  it("loads only the requested page and counts all the user's items of the type", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([LIST_ROW]);
    mocks.prisma.item.count.mockResolvedValue(45);
    mocks.prisma.$queryRaw.mockResolvedValue([]);

    const { rows, totalCount } = await getItemsByType("user-1", "type-snippet", { skip: 42, take: 21 });

    const { orderBy, skip, take } = mocks.prisma.item.findMany.mock.calls[0][0];
    expect([skip, take]).toEqual([42, 21]);
    expect(orderBy).toEqual([{ isPinned: "desc" }, { updatedAt: "desc" }, { id: "desc" }]);
    expect(mocks.prisma.item.count).toHaveBeenCalledWith({
      where: { userId: "user-1", itemTypeId: "type-snippet" },
    });
    expect(rows.map((item) => item.id)).toEqual(["item-1"]);
    expect(totalCount).toBe(45);
  });

  it("uses the content preview, and allows quick copy for text and links only", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([
      LIST_ROW,
      { ...LIST_ROW, id: "item-2", url: "https://a.dev", itemType: { name: "link" } },
      { ...LIST_ROW, id: "item-3", fileName: "guide.pdf", fileSize: 10, itemType: { name: "file" } },
    ]);
    mocks.prisma.item.count.mockResolvedValue(3);
    mocks.prisma.$queryRaw.mockResolvedValue([{ id: "item-1", preview: "export function" }]);

    const { rows: items } = await getItemsByType("user-1", "type-snippet", RANGE);

    expect(items.map(({ preview, canCopy }) => ({ preview, canCopy }))).toEqual([
      { preview: "export function", canCopy: true },
      { preview: "https://a.dev", canCopy: true },
      { preview: "guide.pdf", canCopy: false },
    ]);
    expect(items[0]).toMatchObject({ typeName: "snippet", tags: ["react"] });
  });
});

describe("getItemCopyText", () => {
  it("returns the full content of the user's own item", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue({ content: "full content", url: null });

    expect(await getItemCopyText("user-1", "item-1")).toBe("full content");
    expect(mocks.prisma.item.findFirst).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1" },
      select: { content: true, url: true },
    });
  });

  it("falls back to the URL for links", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue({ content: null, url: "https://a.dev" });

    expect(await getItemCopyText("user-1", "item-1")).toBe("https://a.dev");
  });

  it("returns null when the item is missing, not theirs or has nothing to copy", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue(null);
    expect(await getItemCopyText("user-1", "item-1")).toBeNull();

    mocks.prisma.item.findFirst.mockResolvedValue({ content: "", url: null });
    expect(await getItemCopyText("user-1", "item-1")).toBeNull();
  });
});

describe("getItemFile", () => {
  it("only finds FILE items among the user's own items", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue({ fileUrl: "uploads/user-1/abc.pdf", fileName: "guide.pdf" });

    const file = await getItemFile("user-1", "item-1");

    expect(mocks.prisma.item.findFirst).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1", contentType: "FILE" },
      select: { fileUrl: true, fileName: true },
    });
    expect(file).toEqual({ key: "uploads/user-1/abc.pdf", fileName: "guide.pdf" });
  });

  it("returns null when the item is missing, not theirs or has no stored file", async () => {
    mocks.prisma.item.findFirst.mockResolvedValue(null);
    expect(await getItemFile("user-1", "item-1")).toBeNull();

    mocks.prisma.item.findFirst.mockResolvedValue({ fileUrl: null, fileName: "old.pdf" });
    expect(await getItemFile("user-1", "item-1")).toBeNull();
  });
});
describe("getItemsByCollection", () => {
  const RANGE = { skip: 0, take: 21 };

  it("lists the user's items in the collection, pinned first, without full content", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([]);
    mocks.prisma.item.count.mockResolvedValue(0);

    await getItemsByCollection("user-1", "col-1", RANGE);

    const { where, orderBy, select } = mocks.prisma.item.findMany.mock.calls[0][0];
    expect(where).toEqual({ userId: "user-1", collections: { some: { collectionId: "col-1" } } });
    expect(orderBy[0]).toEqual({ isPinned: "desc" });
    expect(select).not.toHaveProperty("content");
  });

  it("loads only the requested page and counts every item in the collection", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([]);
    mocks.prisma.item.count.mockResolvedValue(30);

    const { rows, totalCount } = await getItemsByCollection("user-1", "col-1", { skip: 21, take: 21 });

    const { skip, take } = mocks.prisma.item.findMany.mock.calls[0][0];
    expect([skip, take]).toEqual([21, 21]);
    expect(mocks.prisma.item.count).toHaveBeenCalledWith({
      where: { userId: "user-1", collections: { some: { collectionId: "col-1" } } },
    });
    expect(rows).toEqual([]);
    expect(totalCount).toBe(30);
  });

  it("returns items in the card shape with their previews", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([
      {
        id: "item-1",
        title: "useDebounce hook",
        description: null,
        url: null,
        fileName: null,
        fileSize: null,
        isFavorite: false,
        isPinned: true,
        createdAt: new Date("2026-02-12T10:00:00.000Z"),
        updatedAt: new Date("2026-03-01T08:30:00.000Z"),
        itemType: { name: "snippet" },
        tags: [{ name: "react" }],
      },
    ]);
    mocks.prisma.$queryRaw.mockResolvedValue([{ id: "item-1", preview: "export function" }]);

    mocks.prisma.item.count.mockResolvedValue(1);

    const {
      rows: [item],
    } = await getItemsByCollection("user-1", "col-1", RANGE);

    expect(item).toMatchObject({ preview: "export function", canCopy: true, typeName: "snippet", tags: ["react"] });
  });
});

describe("getFavoriteItems", () => {
  it("loads all the user's favorite items, pinned first, without full content, up to the cap", async () => {
    mocks.prisma.item.findMany.mockResolvedValue([]);

    const items = await getFavoriteItems("user-1");

    const { where, orderBy, select, skip, take } = mocks.prisma.item.findMany.mock.calls[0][0];
    expect(where).toEqual({ userId: "user-1", isFavorite: true });
    expect(orderBy[0]).toEqual({ isPinned: "desc" });
    expect(select).not.toHaveProperty("content");
    expect(skip).toBeUndefined();
    expect(take).toBe(FAVORITE_ITEMS_LIMIT);
    expect(mocks.prisma.item.count).not.toHaveBeenCalled();
    expect(items).toEqual([]);
  });
});
