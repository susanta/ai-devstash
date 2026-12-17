import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const tx = { item: { update: vi.fn() } };
  return {
    tx,
    prisma: {
      item: { findFirst: vi.fn(), deleteMany: vi.fn(), create: vi.fn() },
      itemType: { findFirst: vi.fn() },
      $transaction: vi.fn((callback: (client: typeof tx) => unknown) => callback(tx)),
    },
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import {
  createItem,
  deleteItem,
  getItemDetail,
  getItemFile,
  getOwnedItemTypeName,
  updateItem,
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
  };

  beforeEach(() => {
    mocks.tx.item.update.mockResolvedValue({ ...ITEM_ROW, title: "New title" });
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
      },
    });
  });

  it("stores links as URL content", async () => {
    await createItem("user-1", { typeName: "link", title: "Docs", description: null, url: "https://a.dev", tags: [] });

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