import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getSearchItems: vi.fn(),
  getCollections: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/items", () => ({ getSearchItems: mocks.getSearchItems }));
vi.mock("@/lib/db/collections", () => ({ getCollections: mocks.getCollections }));

import { getSearchData } from "@/actions/search";

const ITEMS = [{ id: "item-1", title: "useDebounce hook", typeName: "snippet", preview: "export function" }];
const COLLECTIONS = [
  {
    id: "col-1",
    name: "React Patterns",
    description: "Hooks",
    isFavorite: true,
    itemCount: 3,
    typeNames: ["snippet"],
    dominantType: "snippet",
  },
];

function signInAs(userId: string | null) {
  mocks.auth.mockResolvedValue(userId ? { user: { id: userId } } : null);
}

describe("getSearchData", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.getSearchItems.mockResolvedValue(ITEMS);
    mocks.getCollections.mockResolvedValue(COLLECTIONS);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await getSearchData()).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.getSearchItems).not.toHaveBeenCalled();
    expect(mocks.getCollections).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    expect(await getSearchData()).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.getSearchItems).not.toHaveBeenCalled();
  });

  it("returns the signed-in user's items and collections, trimmed to what search needs", async () => {
    const result = await getSearchData();

    expect(mocks.getSearchItems).toHaveBeenCalledWith("user-1");
    expect(mocks.getCollections).toHaveBeenCalledWith("user-1");
    expect(result).toEqual({
      success: true,
      data: { items: ITEMS, collections: [{ id: "col-1", name: "React Patterns", itemCount: 3 }] },
    });
  });

  it("returns a generic error when the database fails", async () => {
    mocks.getCollections.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await getSearchData()).toEqual({ success: false, error: "Could not load search. Please try again." });
  });
});
