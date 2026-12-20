import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  getEditorPreferences: vi.fn(),
  updateEditorPreferences: vi.fn(),
}));

vi.mock("@/auth", () => ({ auth: mocks.auth }));
vi.mock("@/lib/db/users", () => ({
  getEditorPreferences: mocks.getEditorPreferences,
  updateEditorPreferences: mocks.updateEditorPreferences,
}));

import { getEditorPreferences, updateEditorPreferences } from "@/actions/editor-preferences";
import type { EditorPreferences } from "@/lib/editor-preferences";

const NOT_SIGNED_IN = { success: false, error: "You need to be signed in to do that." };

const PREFERENCES: EditorPreferences = {
  fontSize: 16,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  theme: "monokai",
};

function signInAs(userId: string | null) {
  mocks.auth.mockResolvedValue(userId ? { user: { id: userId } } : null);
}

describe("getEditorPreferences", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.getEditorPreferences.mockResolvedValue(PREFERENCES);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await getEditorPreferences()).toEqual(NOT_SIGNED_IN);
    expect(mocks.getEditorPreferences).not.toHaveBeenCalled();
  });

  it("refuses a session whose refresh token was revoked", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "user-1" }, error: "RefreshTokenError" });

    expect(await getEditorPreferences()).toEqual(NOT_SIGNED_IN);
    expect(mocks.getEditorPreferences).not.toHaveBeenCalled();
  });

  it("returns the signed-in user's preferences", async () => {
    expect(await getEditorPreferences()).toEqual({ success: true, data: PREFERENCES });
    expect(mocks.getEditorPreferences).toHaveBeenCalledWith("user-1");
  });

  it("returns a generic error when loading fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getEditorPreferences.mockRejectedValue(new Error("db down"));

    expect(await getEditorPreferences()).toEqual({
      success: false,
      error: "Could not load your editor preferences.",
    });
  });
});

describe("updateEditorPreferences", () => {
  beforeEach(() => {
    signInAs("user-1");
    mocks.updateEditorPreferences.mockResolvedValue(true);
  });

  it("refuses when signed out", async () => {
    signInAs(null);

    expect(await updateEditorPreferences(PREFERENCES)).toEqual(NOT_SIGNED_IN);
    expect(mocks.updateEditorPreferences).not.toHaveBeenCalled();
  });

  it.each([
    ["an unlisted font size", { fontSize: 15 }],
    ["an unknown theme", { theme: "solarized" }],
    ["an extra key", { isPro: true }],
  ])("rejects %s without touching the database", async (_label, change) => {
    const input = { ...PREFERENCES, ...change } as unknown as EditorPreferences;

    expect(await updateEditorPreferences(input)).toEqual({
      success: false,
      error: "Those editor preferences aren't valid.",
    });
    expect(mocks.updateEditorPreferences).not.toHaveBeenCalled();
  });

  it("saves the preferences for the signed-in user and returns them", async () => {
    expect(await updateEditorPreferences(PREFERENCES)).toEqual({ success: true, data: PREFERENCES });
    expect(mocks.updateEditorPreferences).toHaveBeenCalledWith("user-1", PREFERENCES);
  });

  it("treats a missing user as signed out", async () => {
    mocks.updateEditorPreferences.mockResolvedValue(false);

    expect(await updateEditorPreferences(PREFERENCES)).toEqual(NOT_SIGNED_IN);
  });

  it("returns a generic error when saving fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.updateEditorPreferences.mockRejectedValue(new Error("db down"));

    expect(await updateEditorPreferences(PREFERENCES)).toEqual({
      success: false,
      error: "Could not save your editor preferences. Please try again.",
    });
  });
});
