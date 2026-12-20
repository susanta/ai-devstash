import { describe, expect, it } from "vitest";

import {
  DEFAULT_EDITOR_PREFERENCES,
  editorPreferencesSchema,
  getEditorLineHeight,
  parseEditorPreferences,
  type EditorPreferences,
} from "@/lib/editor-preferences";

const CUSTOM: EditorPreferences = {
  fontSize: 16,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  theme: "monokai",
};

describe("DEFAULT_EDITOR_PREFERENCES", () => {
  it("wraps words, hides the minimap and uses vs-dark", () => {
    expect(DEFAULT_EDITOR_PREFERENCES).toEqual({
      fontSize: 12,
      tabSize: 2,
      wordWrap: true,
      minimap: false,
      theme: "vs-dark",
    });
  });
});

describe("editorPreferencesSchema", () => {
  it("accepts a complete, valid object", () => {
    expect(editorPreferencesSchema.parse(CUSTOM)).toEqual(CUSTOM);
  });

  it.each([
    ["an unlisted font size", { fontSize: 15 }],
    ["an unlisted tab size", { tabSize: 3 }],
    ["a font size as a string", { fontSize: "16" }],
    ["an unknown theme", { theme: "solarized" }],
    ["a non-boolean word wrap", { wordWrap: "on" }],
    ["an extra key", { extra: true }],
  ])("rejects %s", (_label, change) => {
    expect(editorPreferencesSchema.safeParse({ ...CUSTOM, ...change }).success).toBe(false);
  });

  it("rejects a partial object", () => {
    const partial: Partial<EditorPreferences> = { ...CUSTOM };
    delete partial.theme;
    expect(editorPreferencesSchema.safeParse(partial).success).toBe(false);
  });
});

describe("parseEditorPreferences", () => {
  it.each([
    ["null", null],
    ["undefined", undefined],
    ["a string", "vs-dark"],
    ["a number", 12],
    ["an array", [CUSTOM]],
  ])("returns the defaults for %s", (_label, value) => {
    expect(parseEditorPreferences(value)).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });

  it("keeps a valid stored object", () => {
    expect(parseEditorPreferences(CUSTOM)).toEqual(CUSTOM);
  });

  it("fills missing fields with defaults", () => {
    expect(parseEditorPreferences({ theme: "github-dark" })).toEqual({
      ...DEFAULT_EDITOR_PREFERENCES,
      theme: "github-dark",
    });
  });

  it("replaces only the invalid fields and drops unknown keys", () => {
    expect(parseEditorPreferences({ ...CUSTOM, fontSize: 99, theme: "nope", extra: "x" })).toEqual({
      ...CUSTOM,
      fontSize: DEFAULT_EDITOR_PREFERENCES.fontSize,
      theme: DEFAULT_EDITOR_PREFERENCES.theme,
    });
  });

  it("returns a fresh object each time", () => {
    const parsed = parseEditorPreferences(null);
    parsed.fontSize = 20;
    expect(DEFAULT_EDITOR_PREFERENCES.fontSize).toBe(12);
  });
});

describe("getEditorLineHeight", () => {
  it("keeps 20px lines for small fonts", () => {
    expect(getEditorLineHeight(12)).toBe(20);
    expect(getEditorLineHeight(13)).toBe(21);
  });

  it("scales with larger fonts", () => {
    expect(getEditorLineHeight(16)).toBe(26);
    expect(getEditorLineHeight(20)).toBe(32);
  });
});
