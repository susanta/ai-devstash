import type { Monaco } from "@monaco-editor/react";

import type { EditorTheme } from "@/lib/editor-preferences";

type MonacoThemeData = Parameters<Monaco["editor"]["defineTheme"]>[1];

interface EditorThemeConfig {
  /** Name registered with `monaco.editor.defineTheme`. */
  monacoName: string;
  /** Tailwind classes for the window frame around Monaco, matching the theme's colours. */
  bodyClassName: string;
  headerClassName: string;
  data: MonacoThemeData;
}

const SCROLLBAR_COLORS = {
  "scrollbarSlider.background": "#ffffff1a",
  "scrollbarSlider.hoverBackground": "#ffffff2e",
  "scrollbarSlider.activeBackground": "#ffffff40",
};

export const EDITOR_THEME_CONFIGS: Record<EditorTheme, EditorThemeConfig> = {
  "vs-dark": {
    monacoName: "devstash-vs-dark",
    bodyClassName: "bg-[#1e1e1e]",
    headerClassName: "bg-[#2d2d2d]",
    data: {
      base: "vs-dark",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": "#1e1e1e",
        "editor.lineHighlightBackground": "#ffffff08",
        "editorLineNumber.foreground": "#525252",
        "editorLineNumber.activeForeground": "#a3a3a3",
        ...SCROLLBAR_COLORS,
      },
    },
  },
  monokai: {
    monacoName: "devstash-monokai",
    bodyClassName: "bg-[#272822]",
    headerClassName: "bg-[#1e1f1c]",
    data: {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "", foreground: "F8F8F2" },
        { token: "comment", foreground: "75715E", fontStyle: "italic" },
        { token: "string", foreground: "E6DB74" },
        { token: "number", foreground: "AE81FF" },
        { token: "keyword", foreground: "F92672" },
        { token: "operator", foreground: "F92672" },
        { token: "type", foreground: "66D9EF", fontStyle: "italic" },
        { token: "function", foreground: "A6E22E" },
        { token: "variable", foreground: "F8F8F2" },
        { token: "tag", foreground: "F92672" },
        { token: "attribute.name", foreground: "A6E22E" },
        { token: "attribute.value", foreground: "E6DB74" },
        { token: "regexp", foreground: "E6DB74" },
      ],
      colors: {
        "editor.background": "#272822",
        "editor.foreground": "#F8F8F2",
        "editor.lineHighlightBackground": "#3e3d3260",
        "editor.selectionBackground": "#49483e",
        "editorCursor.foreground": "#F8F8F0",
        "editorWhitespace.foreground": "#3b3a32",
        "editorLineNumber.foreground": "#75715e",
        "editorLineNumber.activeForeground": "#c2c2bf",
        ...SCROLLBAR_COLORS,
      },
    },
  },
  "github-dark": {
    monacoName: "devstash-github-dark",
    bodyClassName: "bg-[#0d1117]",
    headerClassName: "bg-[#161b22]",
    data: {
      base: "vs-dark",
      inherit: true,
      rules: [
        { token: "", foreground: "E6EDF3" },
        { token: "comment", foreground: "8B949E", fontStyle: "italic" },
        { token: "string", foreground: "A5D6FF" },
        { token: "number", foreground: "79C0FF" },
        { token: "keyword", foreground: "FF7B72" },
        { token: "operator", foreground: "FF7B72" },
        { token: "type", foreground: "FFA657" },
        { token: "function", foreground: "D2A8FF" },
        { token: "variable", foreground: "FFA657" },
        { token: "tag", foreground: "7EE787" },
        { token: "attribute.name", foreground: "79C0FF" },
        { token: "attribute.value", foreground: "A5D6FF" },
        { token: "regexp", foreground: "A5D6FF" },
      ],
      colors: {
        "editor.background": "#0d1117",
        "editor.foreground": "#e6edf3",
        "editor.lineHighlightBackground": "#6e76811a",
        "editor.selectionBackground": "#264f78",
        "editorCursor.foreground": "#e6edf3",
        "editorLineNumber.foreground": "#6e7681",
        "editorLineNumber.activeForeground": "#e6edf3",
        ...SCROLLBAR_COLORS,
      },
    },
  },
};

/** Registers every DevStash theme; safe to call on each mount (redefining overwrites with the same data). */
export function defineEditorThemes(monaco: Monaco): void {
  for (const config of Object.values(EDITOR_THEME_CONFIGS)) {
    monaco.editor.defineTheme(config.monacoName, config.data);
  }
}
