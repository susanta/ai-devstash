import { describe, expect, it } from "vitest";

import { isCommandPaletteShortcut } from "@/lib/keyboard";

const NO_MODIFIERS = { metaKey: false, ctrlKey: false, altKey: false };

describe("isCommandPaletteShortcut", () => {
  it("matches Cmd+K and Ctrl+K in either case", () => {
    expect(isCommandPaletteShortcut({ ...NO_MODIFIERS, key: "k", metaKey: true })).toBe(true);
    expect(isCommandPaletteShortcut({ ...NO_MODIFIERS, key: "K", ctrlKey: true })).toBe(true);
  });

  it("ignores K without Cmd/Ctrl, with Alt, and other keys", () => {
    expect(isCommandPaletteShortcut({ ...NO_MODIFIERS, key: "k" })).toBe(false);
    expect(isCommandPaletteShortcut({ ...NO_MODIFIERS, key: "k", ctrlKey: true, altKey: true })).toBe(false);
    expect(isCommandPaletteShortcut({ ...NO_MODIFIERS, key: "j", metaKey: true })).toBe(false);
  });

  it("doesn't throw for keydown events without a key (browser autofill)", () => {
    expect(isCommandPaletteShortcut({ ...NO_MODIFIERS, key: undefined, ctrlKey: true })).toBe(false);
    expect(isCommandPaletteShortcut({ ...NO_MODIFIERS })).toBe(false);
  });
});
