import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createCollection: vi.fn(),
  updateCollection: vi.fn(),
  deleteCollection: vi.fn(),
  getCollectionOptions: vi.fn(),
  setCollectionFavorite: vi.fn(),
  getCollectionLimitError: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/billing/usage-limits", () => ({ getCollectionLimitError: mocks.getCollectionLimitError }));
vi.mock("@/lib/db/collections", () => ({
  createCollection: mocks.createCollection,
  updateCollection: mocks.updateCollection,
  deleteCollection: mocks.deleteCollection,
  getCollectionOptions: mocks.getCollectionOptions,
  setCollectionFavorite: mocks.setCollectionFavorite,
}));

import {
  createCollection,
  deleteCollection,
  getCollectionOptions,
  setCollectionFavorite,
  updateCollection,
} from "@/actions/collections";
import type { CollectionSummary } from "@/lib/db/collections";

const CREATED: CollectionSummary = {
  id: "col-1",
  name: "React Patterns",
  description: "Hooks and components",
  isFavorite: false,
  itemCount: 0,
  typeNames: [],
  dominantType: null,
};

function signInAs(userId: string | null) {
  mocks.auth.mockResolvedValue(userId ? { user: { id: userId } } : null);
}

describe("createCollection", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.createCollection.mockResolvedValue(CREATED);
    // Allowed by default, as with PRO_GATING_ENABLED off.
    mocks.getCollectionLimitError.mockResolvedValue(null);
  });

  it("refuses a new collection over the free plan limit without inserting", async () => {
    const limitError = "Free plan limit reached: 3 collections. Upgrade to Pro for unlimited collections.";
    mocks.getCollectionLimitError.mockResolvedValue(limitError);

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({ success: false, error: limitError });
    expect(mocks.getCollectionLimitError).toHaveBeenCalledWith("user-1");
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("returns a generic error when the limit lookup fails", async () => {
    mocks.getCollectionLimitError.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await createCollection({ name: "React Patterns" });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error).toBe("Could not create this collection. Please try again.");
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("checks the limit only after the input is valid", async () => {
    await createCollection({ name: "  " });

    expect(mocks.getCollectionLimitError).not.toHaveBeenCalled();
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input without touching the database", async () => {
    const result = await createCollection({ name: "   " });

    expect(result).toEqual({
      success: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: { name: ["Name is required"] },
    });
    expect(mocks.createCollection).not.toHaveBeenCalled();
  });

  it("creates the collection for the signed-in user with validated data and returns it", async () => {
    const result = await createCollection({ name: "  React Patterns ", description: "  " });

    expect(mocks.createCollection).toHaveBeenCalledWith("user-1", { name: "React Patterns", description: null });
    expect(result).toEqual({ success: true, data: CREATED });
  });

  it("returns a generic error when the database fails", async () => {
    mocks.createCollection.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await createCollection({ name: "React Patterns" });

    expect(result).toEqual({ success: false, error: "Could not create this collection. Please try again." });
  });
});

describe("updateCollection", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.updateCollection.mockResolvedValue(true);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    const result = await updateCollection("col-1", { name: "React Patterns" });

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    const result = await updateCollection("col-1", { name: "React Patterns" });

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("refuses an empty collection id", async () => {
    const result = await updateCollection("", { name: "React Patterns" });

    expect(result).toEqual({ success: false, error: "This collection no longer exists." });
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input without touching the database", async () => {
    const result = await updateCollection("col-1", { name: "" });

    expect(result).toEqual({
      success: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: { name: ["Name is required"] },
    });
    expect(mocks.updateCollection).not.toHaveBeenCalled();
  });

  it("saves validated data for the signed-in user and returns it", async () => {
    const result = await updateCollection("col-1", { name: " Hooks ", description: "  " });

    expect(mocks.updateCollection).toHaveBeenCalledWith("user-1", "col-1", { name: "Hooks", description: null });
    expect(result).toEqual({ success: true, data: { id: "col-1", name: "Hooks", description: null } });
  });

  it("reports a collection that is missing or someone else's", async () => {
    mocks.updateCollection.mockResolvedValue(false);

    const result = await updateCollection("other-users-col", { name: "Hooks" });

    expect(result).toEqual({ success: false, error: "This collection no longer exists." });
  });

  it("returns a generic error when the database fails", async () => {
    mocks.updateCollection.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await updateCollection("col-1", { name: "Hooks" });

    expect(result).toEqual({ success: false, error: "Could not save your changes. Please try again." });
  });
});

describe("deleteCollection", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.deleteCollection.mockResolvedValue(true);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await deleteCollection("col-1")).toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.deleteCollection).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    expect(await deleteCollection("col-1")).toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.deleteCollection).not.toHaveBeenCalled();
  });

  it("refuses an empty collection id", async () => {
    expect(await deleteCollection("")).toEqual({ success: false, error: "This collection no longer exists." });
    expect(mocks.deleteCollection).not.toHaveBeenCalled();
  });

  it("deletes the signed-in user's collection", async () => {
    const result = await deleteCollection("col-1");

    expect(mocks.deleteCollection).toHaveBeenCalledWith("user-1", "col-1");
    expect(result).toEqual({ success: true, data: { id: "col-1" } });
  });

  it("reports a collection that is missing or someone else's", async () => {
    mocks.deleteCollection.mockResolvedValue(false);

    expect(await deleteCollection("other-users-col")).toEqual({
      success: false,
      error: "This collection no longer exists.",
    });
  });

  it("returns a generic error when the database fails", async () => {
    mocks.deleteCollection.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await deleteCollection("col-1")).toEqual({
      success: false,
      error: "Could not delete this collection. Please try again.",
    });
  });
});

describe("setCollectionFavorite", () => {
  const NOT_FOUND = { success: false, error: "This collection no longer exists." };
  const SAVE_ERROR = { success: false, error: "Could not update this favorite. Please try again." };

  beforeEach(() => {
    signInAs("user-1");
    mocks.setCollectionFavorite.mockResolvedValue(true);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await setCollectionFavorite("col-1", true)).toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.setCollectionFavorite).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    expect(await setCollectionFavorite("col-1", true)).toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.setCollectionFavorite).not.toHaveBeenCalled();
  });

  it("refuses an empty collection id without touching the database", async () => {
    expect(await setCollectionFavorite("", true)).toEqual(NOT_FOUND);
    expect(mocks.setCollectionFavorite).not.toHaveBeenCalled();
  });

  it("refuses a non-boolean favorite state without touching the database", async () => {
    expect(await setCollectionFavorite("col-1", 1 as unknown as boolean)).toEqual(SAVE_ERROR);
    expect(mocks.setCollectionFavorite).not.toHaveBeenCalled();
  });

  it.each([true, false])("saves isFavorite = %s for the signed-in user's collection", async (isFavorite) => {
    const result = await setCollectionFavorite("col-1", isFavorite);

    expect(mocks.setCollectionFavorite).toHaveBeenCalledWith("user-1", "col-1", isFavorite);
    expect(result).toEqual({ success: true, data: { id: "col-1", isFavorite } });
  });

  it("refuses collections that are missing or not the user's", async () => {
    mocks.setCollectionFavorite.mockResolvedValue(false);

    expect(await setCollectionFavorite("someone-elses", true)).toEqual(NOT_FOUND);
  });

  it("returns a generic error when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.setCollectionFavorite.mockRejectedValue(new Error("db down"));

    expect(await setCollectionFavorite("col-1", true)).toEqual(SAVE_ERROR);
  });
});

describe("getCollectionOptions", () => {
  const OPTIONS = [{ id: "col-1", name: "React Patterns" }];

  beforeEach(() => {
    signInAs("user-1");
    mocks.getCollectionOptions.mockResolvedValue(OPTIONS);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await getCollectionOptions()).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.getCollectionOptions).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    expect(await getCollectionOptions()).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.getCollectionOptions).not.toHaveBeenCalled();
  });

  it("returns the signed-in user's collections", async () => {
    const result = await getCollectionOptions();

    expect(mocks.getCollectionOptions).toHaveBeenCalledWith("user-1");
    expect(result).toEqual({ success: true, data: OPTIONS });
  });

  it("returns a generic error when the database fails", async () => {
    mocks.getCollectionOptions.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await getCollectionOptions()).toEqual({ success: false, error: "Could not load your collections." });
  });
});
