import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getOwnedItemTypeName: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
  createItem: vi.fn(),
  getItemCopyText: vi.fn(),
  setItemFavorite: vi.fn(),
  setItemPin: vi.fn(),
  updatePromptContent: vi.fn(),
  deleteFromR2: vi.fn(),
  areCollectionsOwnedBy: vi.fn(),
  getItemLimitError: vi.fn(),
  hasProAccess: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/collections", () => ({ areCollectionsOwnedBy: mocks.areCollectionsOwnedBy }));
vi.mock("@/lib/r2", () => ({ deleteFromR2: mocks.deleteFromR2 }));
vi.mock("@/lib/billing/usage-limits", () => ({
  UPLOADS_PRO_ERROR: "File and image uploads are a Pro feature.",
  getItemLimitError: mocks.getItemLimitError,
  hasProAccess: mocks.hasProAccess,
}));
vi.mock("@/lib/db/items", () => ({
  getOwnedItemTypeName: mocks.getOwnedItemTypeName,
  updateItem: mocks.updateItem,
  deleteItem: mocks.deleteItem,
  createItem: mocks.createItem,
  getItemCopyText: mocks.getItemCopyText,
  setItemFavorite: mocks.setItemFavorite,
  setItemPin: mocks.setItemPin,
  updatePromptContent: mocks.updatePromptContent,
}));

import {
  createItem,
  deleteItem,
  getItemCopyText,
  savePromptContent,
  setItemFavorite,
  toggleItemPin,
  updateItem,
  updateItemFromForm,
} from "@/actions/items";
import type { CreateItemInput, UpdateItemInput } from "@/lib/validations/items";
import type { ItemDetail } from "@/types/item";

const INPUT: UpdateItemInput = {
  title: "  New title  ",
  description: "New description",
  content: "console.log(1);",
  language: "javascript",
  url: "https://example.com",
  tags: ["react", "react", "hooks"],
  collectionIds: ["col-1", "col-2", "col-1"],
};

const UPDATED_ITEM = { id: "item-1", title: "New title" } as ItemDetail;

const INVALID_COLLECTIONS_RESULT = {
  success: false,
  error: "Please fix the highlighted fields.",
  fieldErrors: { collectionIds: ["Some collections no longer exist. Choose them again."] },
};

beforeEach(() => {
  mocks.areCollectionsOwnedBy.mockResolvedValue(true);
  // Free-plan checks allow by default (as with PRO_GATING_ENABLED off).
  mocks.getItemLimitError.mockResolvedValue(null);
  mocks.hasProAccess.mockResolvedValue(true);
});

function signInAs(userId: string | null) {
  mocks.auth.mockResolvedValue(userId ? { user: { id: userId } } : null);
}

/** A session whose refresh token was revoked (e.g. after a password reset): still has a user id. */
function signInWithRevokedSession() {
  mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });
}

describe("updateItem", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.getOwnedItemTypeName.mockResolvedValue("snippet");
    mocks.updateItem.mockResolvedValue(UPDATED_ITEM);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    const result = await updateItem("item-1", INPUT);

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.getOwnedItemTypeName).not.toHaveBeenCalled();
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    signInWithRevokedSession();

    const result = await updateItem("item-1", INPUT);

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input without touching the database", async () => {
    const result = await updateItem("item-1", { ...INPUT, title: " ", url: "javascript:alert(1)" });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fieldErrors?.title).toEqual(["Title is required"]);
    expect(result.fieldErrors?.url).toEqual(["Enter a valid http:// or https:// URL"]);
    expect(mocks.getOwnedItemTypeName).not.toHaveBeenCalled();
  });

  it("refuses items the user doesn't own", async () => {
    mocks.getOwnedItemTypeName.mockResolvedValue(null);

    const result = await updateItem("someone-elses-item", INPUT);

    expect(mocks.getOwnedItemTypeName).toHaveBeenCalledWith("user-1", "someone-elses-item");
    expect(result).toEqual({ success: false, error: "This item no longer exists." });
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("saves validated data and returns the updated item", async () => {
    const result = await updateItem("item-1", INPUT);

    expect(mocks.updateItem).toHaveBeenCalledWith("user-1", "item-1", {
      title: "New title",
      description: "New description",
      content: "console.log(1);",
      language: "javascript",
      tags: ["react", "hooks"],
      collectionIds: ["col-1", "col-2"],
    });
    expect(result).toEqual({ success: true, data: UPDATED_ITEM });
  });

  it("only saves the fields the item's type has", async () => {
    mocks.getOwnedItemTypeName.mockResolvedValue("link");

    await updateItem("item-1", INPUT);

    expect(mocks.updateItem).toHaveBeenCalledWith("user-1", "item-1", {
      title: "New title",
      description: "New description",
      url: "https://example.com",
      tags: ["react", "hooks"],
      collectionIds: ["col-1", "col-2"],
    });
  });

  it("checks the chosen collections belong to the user", async () => {
    await updateItem("item-1", INPUT);

    expect(mocks.areCollectionsOwnedBy).toHaveBeenCalledWith("user-1", ["col-1", "col-2"]);
  });

  it("refuses collections that aren't the user's without saving anything", async () => {
    mocks.areCollectionsOwnedBy.mockResolvedValue(false);

    const result = await updateItem("item-1", INPUT);

    expect(result).toEqual(INVALID_COLLECTIONS_RESULT);
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid collection ids without touching the database", async () => {
    const result = await updateItem("item-1", { ...INPUT, collectionIds: [""] });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fieldErrors?.collectionIds).toEqual(["Choose a valid collection"]);
    expect(mocks.areCollectionsOwnedBy).not.toHaveBeenCalled();
  });

  it("returns a generic error when the collections check fails", async () => {
    mocks.areCollectionsOwnedBy.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await updateItem("item-1", INPUT);

    expect(result).toEqual({ success: false, error: "Could not save your changes. Please try again." });
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("refuses an empty item id without touching the database", async () => {
    const result = await updateItem("", INPUT);

    expect(result).toEqual({ success: false, error: "This item no longer exists." });
    expect(mocks.getOwnedItemTypeName).not.toHaveBeenCalled();
  });

  it("returns a generic error when the ownership check fails", async () => {
    mocks.getOwnedItemTypeName.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await updateItem("item-1", INPUT);

    expect(result).toEqual({ success: false, error: "Could not save your changes. Please try again." });
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("returns a generic error when the database fails", async () => {
    mocks.updateItem.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await updateItem("item-1", INPUT);

    expect(result).toEqual({ success: false, error: "Could not save your changes. Please try again." });
  });
});

describe("updateItemFromForm", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.getOwnedItemTypeName.mockResolvedValue("snippet");
    mocks.updateItem.mockResolvedValue(UPDATED_ITEM);
  });

  function editForm(fields: Record<string, string>, collectionIds: string[] = []): FormData {
    const formData = new FormData();
    for (const [name, value] of Object.entries(fields)) formData.set(name, value);
    for (const id of collectionIds) formData.append("collectionIds", id);
    return formData;
  }

  it("saves the posted form fields through the same validation", async () => {
    const result = await updateItemFromForm(
      "item-1",
      editForm({ title: " Title ", description: "", content: "code", language: "ts", tags: "a, b, a" }, [
        "col-1",
        "col-2",
      ]),
    );

    expect(mocks.updateItem).toHaveBeenCalledWith("user-1", "item-1", {
      title: "Title",
      description: null,
      content: "code",
      language: "ts",
      tags: ["a", "b"],
      collectionIds: ["col-1", "col-2"],
    });
    expect(result).toEqual({ success: true, data: UPDATED_ITEM });
  });

  it("returns field errors for an invalid form", async () => {
    const result = await updateItemFromForm("item-1", editForm({ title: "  " }));

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fieldErrors?.title).toEqual(["Title is required"]);
    expect(mocks.updateItem).not.toHaveBeenCalled();
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    const result = await updateItemFromForm("item-1", editForm({ title: "Title" }));

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
  });
});

describe("createItem", () => {
  const CREATE_INPUT: CreateItemInput = { typeName: "snippet", ...INPUT };

  beforeEach(() => {
    signInAs("user-1");
    mocks.createItem.mockResolvedValue(UPDATED_ITEM);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    const result = await createItem(CREATE_INPUT);

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    signInWithRevokedSession();

    const result = await createItem(CREATE_INPUT);

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("returns field errors for invalid input without touching the database", async () => {
    const result = await createItem({ ...CREATE_INPUT, title: " " });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error).toBe("Please fix the highlighted fields.");
    expect(result.fieldErrors?.title).toEqual(["Title is required"]);
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it.each(["custom", "recipe"])("refuses the %s type", async (typeName) => {
    const result = await createItem({ ...CREATE_INPUT, typeName } as unknown as CreateItemInput);

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fieldErrors?.typeName).toEqual(["Choose an item type"]);
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("requires a URL for links", async () => {
    const result = await createItem({ ...CREATE_INPUT, typeName: "link", url: "  " });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.fieldErrors?.url).toEqual(["URL is required"]);
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("creates the item with only the type's fields and returns it", async () => {
    const result = await createItem(CREATE_INPUT);

    expect(mocks.createItem).toHaveBeenCalledWith("user-1", {
      typeName: "snippet",
      title: "New title",
      description: "New description",
      content: "console.log(1);",
      language: "javascript",
      file: null,
      tags: ["react", "hooks"],
      collectionIds: ["col-1", "col-2"],
    });
    expect(mocks.areCollectionsOwnedBy).toHaveBeenCalledWith("user-1", ["col-1", "col-2"]);
    expect(result).toEqual({ success: true, data: UPDATED_ITEM });
  });

  it("keeps only the URL for links", async () => {
    await createItem({ ...CREATE_INPUT, typeName: "link" });

    expect(mocks.createItem).toHaveBeenCalledWith("user-1", {
      typeName: "link",
      title: "New title",
      description: "New description",
      url: "https://example.com",
      file: null,
      tags: ["react", "hooks"],
      collectionIds: ["col-1", "col-2"],
    });
  });

  it("creates the item in no collection when none are chosen", async () => {
    await createItem({ ...CREATE_INPUT, collectionIds: undefined });

    expect(mocks.createItem).toHaveBeenCalledWith("user-1", expect.objectContaining({ collectionIds: [] }));
  });

  it("refuses collections that aren't the user's without creating anything", async () => {
    mocks.areCollectionsOwnedBy.mockResolvedValue(false);

    const result = await createItem(CREATE_INPUT);

    expect(result).toEqual(INVALID_COLLECTIONS_RESULT);
    expect(mocks.createItem).not.toHaveBeenCalled();
  });

  it("returns a generic error when the database fails", async () => {
    mocks.createItem.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await createItem(CREATE_INPUT);

    expect(result).toEqual({ success: false, error: "Could not create this item. Please try again." });
  });

  describe("file and image items", () => {
    const PDF = { key: "uploads/user-1/abc-123.pdf", fileName: "guide.pdf", fileSize: 2048 };
    const PNG = { key: "uploads/user-1/def-456.png", fileName: "logo.png", fileSize: 512 };

    it.each(["file", "image"] as const)("requires an uploaded file for the %s type", async (typeName) => {
      const result = await createItem({ ...CREATE_INPUT, typeName, file: null });

      expect(result.success).toBe(false);
      if (result.success) return;
      expect(result.fieldErrors?.file).toEqual(["Upload a file first"]);
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("creates a file item with its upload and no text fields", async () => {
      await createItem({ ...CREATE_INPUT, typeName: "file", file: PDF });

      expect(mocks.createItem).toHaveBeenCalledWith("user-1", {
        typeName: "file",
        title: "New title",
        description: "New description",
        file: PDF,
        tags: ["react", "hooks"],
        collectionIds: ["col-1", "col-2"],
      });
    });

    it("keeps the upload when the collections check fails", async () => {
      mocks.areCollectionsOwnedBy.mockRejectedValue(new Error("connection lost"));
      vi.spyOn(console, "error").mockImplementation(() => {});

      const result = await createItem({ ...CREATE_INPUT, typeName: "image", file: PNG });

      expect(result).toEqual({ success: false, error: "Could not create this item. Please try again." });
      expect(mocks.createItem).not.toHaveBeenCalled();
      expect(mocks.deleteFromR2).not.toHaveBeenCalled();
    });

    it("refuses another user's upload key without touching the database", async () => {
      const result = await createItem({
        ...CREATE_INPUT,
        typeName: "file",
        file: { ...PDF, key: "uploads/user-2/abc-123.pdf" },
      });

      expect(result).toEqual({
        success: false,
        error: "Please fix the highlighted fields.",
        fieldErrors: { file: ["Upload the file again."] },
      });
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("refuses a key whose extension doesn't fit the type", async () => {
      const result = await createItem({ ...CREATE_INPUT, typeName: "image", file: PDF });

      expect(result.success).toBe(false);
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("ignores a file sent with a text type", async () => {
      await createItem({ ...CREATE_INPUT, file: PNG });

      expect(mocks.createItem).toHaveBeenCalledWith("user-1", expect.objectContaining({ file: null }));
    });

    it("removes the uploaded file when the database fails", async () => {
      mocks.createItem.mockRejectedValue(new Error("connection lost"));
      vi.spyOn(console, "error").mockImplementation(() => {});

      const result = await createItem({ ...CREATE_INPUT, typeName: "image", file: PNG });

      expect(mocks.deleteFromR2).toHaveBeenCalledWith(PNG.key);
      expect(result).toEqual({ success: false, error: "Could not create this item. Please try again." });
    });
  });
  describe("free plan limits", () => {
    const LIMIT_ERROR = "Free plan limit reached: 50 items. Upgrade to Pro for unlimited items.";
    const UPLOADS_ERROR = "File and image uploads are a Pro feature.";
    const PNG = { key: "uploads/user-1/def-456.png", fileName: "logo.png", fileSize: 512 };

    it("refuses a new item over the item limit without inserting", async () => {
      mocks.getItemLimitError.mockResolvedValue(LIMIT_ERROR);

      const result = await createItem(CREATE_INPUT);

      expect(result).toEqual({ success: false, error: LIMIT_ERROR });
      expect(mocks.getItemLimitError).toHaveBeenCalledWith("user-1");
      expect(mocks.createItem).not.toHaveBeenCalled();
      expect(mocks.deleteFromR2).not.toHaveBeenCalled();
    });

    it("removes the uploaded file when the item limit refuses it", async () => {
      mocks.getItemLimitError.mockResolvedValue(LIMIT_ERROR);

      const result = await createItem({ ...CREATE_INPUT, typeName: "image", file: PNG });

      expect(result).toEqual({ success: false, error: LIMIT_ERROR });
      expect(mocks.deleteFromR2).toHaveBeenCalledWith(PNG.key);
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("refuses a file or image item without Pro access and removes the upload", async () => {
      mocks.hasProAccess.mockResolvedValue(false);

      const result = await createItem({ ...CREATE_INPUT, typeName: "image", file: PNG });

      expect(result).toEqual({
        success: false,
        error: UPLOADS_ERROR,
        fieldErrors: { file: [UPLOADS_ERROR] },
      });
      expect(mocks.deleteFromR2).toHaveBeenCalledWith(PNG.key);
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("doesn't check Pro access for text items", async () => {
      mocks.hasProAccess.mockResolvedValue(false);

      const result = await createItem(CREATE_INPUT);

      expect(result.success).toBe(true);
      expect(mocks.hasProAccess).not.toHaveBeenCalled();
    });

    it("keeps the upload when the limit lookup fails", async () => {
      mocks.getItemLimitError.mockRejectedValue(new Error("connection lost"));
      vi.spyOn(console, "error").mockImplementation(() => {});

      const result = await createItem({ ...CREATE_INPUT, typeName: "image", file: PNG });

      expect(result).toEqual({ success: false, error: "Could not create this item. Please try again." });
      expect(mocks.deleteFromR2).not.toHaveBeenCalled();
      expect(mocks.createItem).not.toHaveBeenCalled();
    });

    it("creates the item when the checks allow it", async () => {
      const result = await createItem({ ...CREATE_INPUT, typeName: "image", file: PNG });

      expect(result).toEqual({ success: true, data: UPDATED_ITEM });
      expect(mocks.hasProAccess).toHaveBeenCalledWith("user-1");
    });
  });
});

describe("setItemFavorite", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.setItemFavorite.mockResolvedValue(true);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await setItemFavorite("item-1", true)).toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.setItemFavorite).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    signInWithRevokedSession();

    expect(await setItemFavorite("item-1", true)).toEqual({
      success: false,
      error: "You need to be signed in to do that.",
    });
    expect(mocks.setItemFavorite).not.toHaveBeenCalled();
  });

  it("refuses an empty item id without touching the database", async () => {
    expect(await setItemFavorite("", true)).toEqual({ success: false, error: "This item no longer exists." });
    expect(mocks.setItemFavorite).not.toHaveBeenCalled();
  });

  it("refuses a non-boolean favorite state without touching the database", async () => {
    const result = await setItemFavorite("item-1", "yes" as unknown as boolean);

    expect(result).toEqual({ success: false, error: "Could not update this favorite. Please try again." });
    expect(mocks.setItemFavorite).not.toHaveBeenCalled();
  });

  it.each([true, false])("saves isFavorite = %s for the signed-in user's item", async (isFavorite) => {
    const result = await setItemFavorite("item-1", isFavorite);

    expect(mocks.setItemFavorite).toHaveBeenCalledWith("user-1", "item-1", isFavorite);
    expect(result).toEqual({ success: true, data: { id: "item-1", isFavorite } });
  });

  it("refuses items that are missing or not the user's", async () => {
    mocks.setItemFavorite.mockResolvedValue(false);

    expect(await setItemFavorite("someone-elses-item", true)).toEqual({
      success: false,
      error: "This item no longer exists.",
    });
  });

  it("returns a generic error when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.setItemFavorite.mockRejectedValue(new Error("db down"));

    expect(await setItemFavorite("item-1", true)).toEqual({
      success: false,
      error: "Could not update this favorite. Please try again.",
    });
  });
});

describe("deleteItem", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.deleteItem.mockResolvedValue({ deleted: true, fileKey: null });
    mocks.deleteFromR2.mockResolvedValue(undefined);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    signInWithRevokedSession();

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("refuses an empty item id without touching the database", async () => {
    const result = await deleteItem("");

    expect(result).toEqual({ success: false, error: "This item no longer exists." });
    expect(mocks.deleteItem).not.toHaveBeenCalled();
  });

  it("refuses items that are missing or not the user's", async () => {
    mocks.deleteItem.mockResolvedValue({ deleted: false, fileKey: null });

    const result = await deleteItem("someone-elses-item");

    expect(mocks.deleteItem).toHaveBeenCalledWith("user-1", "someone-elses-item");
    expect(result).toEqual({ success: false, error: "This item no longer exists." });
  });

  it("deletes the user's item and returns its id", async () => {
    const result = await deleteItem("item-1");

    expect(mocks.deleteItem).toHaveBeenCalledWith("user-1", "item-1");
    expect(result).toEqual({ success: true, data: { id: "item-1" } });
    expect(mocks.deleteFromR2).not.toHaveBeenCalled();
  });

  it("deletes the item's file from R2", async () => {
    mocks.deleteItem.mockResolvedValue({ deleted: true, fileKey: "uploads/user-1/abc.pdf" });

    const result = await deleteItem("item-1");

    expect(mocks.deleteFromR2).toHaveBeenCalledWith("uploads/user-1/abc.pdf");
    expect(result).toEqual({ success: true, data: { id: "item-1" } });
  });

  it("still reports success when removing the file from R2 fails", async () => {
    mocks.deleteItem.mockResolvedValue({ deleted: true, fileKey: "uploads/user-1/abc.pdf" });
    mocks.deleteFromR2.mockRejectedValue(new Error("R2 down"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: true, data: { id: "item-1" } });
  });

  it("returns a generic error when the database fails", async () => {
    mocks.deleteItem.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await deleteItem("item-1");

    expect(result).toEqual({ success: false, error: "Could not delete this item. Please try again." });
  });
});

describe("getItemCopyText", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.getItemCopyText.mockResolvedValue("console.log(1);");
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    const result = await getItemCopyText("item-1");

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.getItemCopyText).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    signInWithRevokedSession();

    const result = await getItemCopyText("item-1");

    expect(result).toEqual({ success: false, error: "You need to be signed in to do that." });
    expect(mocks.getItemCopyText).not.toHaveBeenCalled();
  });

  it("refuses an empty item id without touching the database", async () => {
    const result = await getItemCopyText("");

    expect(result).toEqual({ success: false, error: "This item no longer exists." });
    expect(mocks.getItemCopyText).not.toHaveBeenCalled();
  });

  it("returns the full text of the user's own item", async () => {
    const result = await getItemCopyText("item-1");

    expect(mocks.getItemCopyText).toHaveBeenCalledWith("user-1", "item-1");
    expect(result).toEqual({ success: true, data: { text: "console.log(1);" } });
  });

  it("reports nothing to copy for missing, foreign or empty items", async () => {
    mocks.getItemCopyText.mockResolvedValue(null);

    const result = await getItemCopyText("someone-elses-item");

    expect(result).toEqual({ success: false, error: "This item has nothing to copy." });
  });

  it("returns a generic error when the database fails", async () => {
    mocks.getItemCopyText.mockRejectedValue(new Error("connection lost"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await getItemCopyText("item-1");

    expect(result).toEqual({ success: false, error: "Could not copy this item. Please try again." });
  });
});

describe("savePromptContent", () => {
  const SIGNED_OUT = { success: false, error: "You need to be signed in to do that." };
  const NOT_FOUND = { success: false, error: "This item no longer exists." };
  const INVALID = { success: false, error: "The prompt can't be empty or longer than 100,000 characters." };

  beforeEach(() => {
    signInAs("user-1");
    mocks.updatePromptContent.mockResolvedValue(UPDATED_ITEM);
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("refuses when signed out or with a revoked session", async () => {
    signInAs(null);
    expect(await savePromptContent("item-1", "You are a reviewer.")).toEqual(SIGNED_OUT);
    signInWithRevokedSession();
    expect(await savePromptContent("item-1", "You are a reviewer.")).toEqual(SIGNED_OUT);
    expect(mocks.updatePromptContent).not.toHaveBeenCalled();
  });

  it("refuses an empty item id and blank or oversized content without touching the database", async () => {
    expect(await savePromptContent("", "You are a reviewer.")).toEqual(NOT_FOUND);
    expect(await savePromptContent("item-1", "   ")).toEqual(INVALID);
    expect(await savePromptContent("item-1", "x".repeat(100_001))).toEqual(INVALID);
    expect(await savePromptContent("item-1", 42 as unknown as string)).toEqual(INVALID);
    expect(mocks.updatePromptContent).not.toHaveBeenCalled();
  });

  it("saves the trimmed content for the user's item and returns it", async () => {
    expect(await savePromptContent("item-1", "  You are a reviewer.  ")).toEqual({
      success: true,
      data: UPDATED_ITEM,
    });
    expect(mocks.updatePromptContent).toHaveBeenCalledWith("user-1", "item-1", "You are a reviewer.");
  });

  it("refuses items that are missing, not the user's or not prompts", async () => {
    mocks.updatePromptContent.mockResolvedValue(null);
    expect(await savePromptContent("snippet-1", "You are a reviewer.")).toEqual(NOT_FOUND);
  });

  it("returns a generic error when the database fails", async () => {
    mocks.updatePromptContent.mockRejectedValue(new Error("db down"));
    expect(await savePromptContent("item-1", "You are a reviewer.")).toEqual({
      success: false,
      error: "Could not save your changes. Please try again.",
    });
  });
});

describe("toggleItemPin", () => {
  const SIGNED_OUT = { success: false, error: "You need to be signed in to do that." };
  const PIN_ERROR = { success: false, error: "Could not update this pin. Please try again." };

  beforeEach(() => {
    signInAs("user-1");
    mocks.setItemPin.mockResolvedValue(true);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await toggleItemPin("item-1", true)).toEqual(SIGNED_OUT);
    expect(mocks.setItemPin).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    signInWithRevokedSession();

    expect(await toggleItemPin("item-1", true)).toEqual(SIGNED_OUT);
    expect(mocks.setItemPin).not.toHaveBeenCalled();
  });

  it("refuses an empty item id without touching the database", async () => {
    expect(await toggleItemPin("", true)).toEqual({ success: false, error: "This item no longer exists." });
    expect(mocks.setItemPin).not.toHaveBeenCalled();
  });

  it("refuses a non-boolean pin state without touching the database", async () => {
    expect(await toggleItemPin("item-1", "yes" as unknown as boolean)).toEqual(PIN_ERROR);
    expect(mocks.setItemPin).not.toHaveBeenCalled();
  });

  it.each([true, false])("saves isPinned = %s for the signed-in user's item", async (isPinned) => {
    const result = await toggleItemPin("item-1", isPinned);

    expect(mocks.setItemPin).toHaveBeenCalledWith("user-1", "item-1", isPinned);
    expect(result).toEqual({ success: true, data: { id: "item-1", isPinned } });
  });

  it("refuses items that are missing or not the user's", async () => {
    mocks.setItemPin.mockResolvedValue(false);

    expect(await toggleItemPin("someone-elses-item", true)).toEqual({
      success: false,
      error: "This item no longer exists.",
    });
  });

  it("returns a generic error when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.setItemPin.mockRejectedValue(new Error("db down"));

    expect(await toggleItemPin("item-1", true)).toEqual(PIN_ERROR);
  });
});
