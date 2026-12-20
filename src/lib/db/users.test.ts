import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth/session", () => ({ getSessionUserId: vi.fn() }));

import { getEditorPreferences, updateEditorPreferences } from "@/lib/db/users";
import { DEFAULT_EDITOR_PREFERENCES, type EditorPreferences } from "@/lib/editor-preferences";

const CUSTOM: EditorPreferences = {
  fontSize: 14,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  theme: "github-dark",
};

describe("getEditorPreferences", () => {
  it("reads only the preferences column of the given user", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ editorPreferences: CUSTOM });

    expect(await getEditorPreferences("user-1")).toEqual(CUSTOM);
    expect(mocks.prisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: "user-1" },
      select: { editorPreferences: true },
    });
  });

  it("returns the defaults when nothing is saved yet", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue({ editorPreferences: null });

    expect(await getEditorPreferences("user-1")).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });

  it("returns the defaults when the user no longer exists", async () => {
    mocks.prisma.user.findUnique.mockResolvedValue(null);

    expect(await getEditorPreferences("user-1")).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });
});

describe("updateEditorPreferences", () => {
  it("saves the whole object on the given user", async () => {
    mocks.prisma.user.updateMany.mockResolvedValue({ count: 1 });

    expect(await updateEditorPreferences("user-1", CUSTOM)).toBe(true);
    expect(mocks.prisma.user.updateMany).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { editorPreferences: CUSTOM },
    });
  });

  it("returns false when no user matched", async () => {
    mocks.prisma.user.updateMany.mockResolvedValue({ count: 0 });

    expect(await updateEditorPreferences("gone", CUSTOM)).toBe(false);
  });
});
