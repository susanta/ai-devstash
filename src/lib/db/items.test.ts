import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    item: { findFirst: vi.fn() },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));

import { getItemDetail } from "@/lib/db/items";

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
