import { z } from "zod";

export const EDITOR_FONT_SIZES = [12, 13, 14, 16, 18, 20] as const;
export const EDITOR_TAB_SIZES = [2, 4, 8] as const;
export const EDITOR_THEMES = ["vs-dark", "monokai", "github-dark"] as const;

export type EditorFontSize = (typeof EDITOR_FONT_SIZES)[number];
export type EditorTabSize = (typeof EDITOR_TAB_SIZES)[number];
export type EditorTheme = (typeof EDITOR_THEMES)[number];

export interface EditorPreferences {
  fontSize: EditorFontSize;
  tabSize: EditorTabSize;
  wordWrap: boolean;
  minimap: boolean;
  theme: EditorTheme;
}

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  fontSize: 12,
  tabSize: 2,
  wordWrap: true,
  minimap: false,
  theme: "vs-dark",
};

export const EDITOR_THEME_LABELS: Record<EditorTheme, string> = {
  "vs-dark": "VS Dark",
  monokai: "Monokai",
  "github-dark": "GitHub Dark",
};

/** The full preferences object the settings form saves; unknown keys are rejected. */
export const editorPreferencesSchema = z.strictObject({
  fontSize: z.literal(EDITOR_FONT_SIZES),
  tabSize: z.literal(EDITOR_TAB_SIZES),
  wordWrap: z.boolean(),
  minimap: z.boolean(),
  theme: z.enum(EDITOR_THEMES),
});

const fieldSchemas = editorPreferencesSchema.shape;

/**
 * Reads the stored JSON column: each valid field is kept and anything missing or invalid
 * (including a null column or a non-object) falls back to its default.
 */
export function parseEditorPreferences(value: unknown): EditorPreferences {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ...DEFAULT_EDITOR_PREFERENCES };
  }

  const stored = value as Record<string, unknown>;
  const field = <K extends keyof EditorPreferences>(key: K): EditorPreferences[K] => {
    const parsed = fieldSchemas[key].safeParse(stored[key]);
    return parsed.success ? (parsed.data as EditorPreferences[K]) : DEFAULT_EDITOR_PREFERENCES[key];
  };

  return {
    fontSize: field("fontSize"),
    tabSize: field("tabSize"),
    wordWrap: field("wordWrap"),
    minimap: field("minimap"),
    theme: field("theme"),
  };
}

/** Monaco line height for a font size; 12px keeps the editor's original 20px lines. */
export function getEditorLineHeight(fontSize: number): number {
  return Math.max(20, Math.round(fontSize * 1.6));
}
