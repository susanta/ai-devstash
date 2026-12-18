import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createCollection: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/collections", () => ({ createCollection: mocks.createCollection }));

import { createCollection } from "@/actions/collections";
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
