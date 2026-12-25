import type { EditorProps } from "@monaco-editor/react";

import { getEditorLineHeight, type EditorPreferences } from "@/lib/editor-preferences";

export type MonacoOptions = NonNullable<EditorProps["options"]>;

/** Space above and below the code, in px. */
export const EDITOR_PADDING = 12;
/** Tallest the editor grows before it scrolls, in px. */
export const EDITOR_MAX_HEIGHT = 400;

interface MonacoOptionsContext {
  /** Display only (no `onChange`): no line numbers, folding, line highlight or context menu. */
  isDisplay: boolean;
  readOnly: boolean;
  ariaLabel: string;
}

/** Monaco options from the user's editor preferences and how the editor is used. */
export function getMonacoOptions(
  preferences: EditorPreferences,
  { isDisplay, readOnly, ariaLabel }: MonacoOptionsContext,
): MonacoOptions {
  return {
    readOnly: isDisplay || readOnly,
    domReadOnly: isDisplay || readOnly,
    ariaLabel,
    fontSize: preferences.fontSize,
    lineHeight: getEditorLineHeight(preferences.fontSize),
    fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
    padding: { top: EDITOR_PADDING, bottom: EDITOR_PADDING },
    minimap: { enabled: preferences.minimap },
    scrollBeyondLastLine: false,
    wordWrap: preferences.wordWrap ? "on" : "off",
    lineNumbers: isDisplay ? "off" : "on",
    folding: !isDisplay,
    renderLineHighlight: isDisplay ? "none" : "line",
    overviewRulerLanes: 0,
    hideCursorInOverviewRuler: true,
    contextmenu: !isDisplay,
    automaticLayout: true,
    tabSize: preferences.tabSize,
    detectIndentation: false,
    scrollbar: {
      verticalScrollbarSize: 8,
      horizontalScrollbarSize: 8,
      useShadows: false,
      alwaysConsumeMouseWheel: false,
    },
  };
}

/** Keeps an editor height between `minHeight` and the maximum. */
export function clampEditorHeight(height: number, minHeight: number): number {
  return Math.min(Math.max(height, minHeight), EDITOR_MAX_HEIGHT);
}

/** Height before Monaco reports its own, so the editor doesn't jump on load. */
export function estimateEditorHeight(value: string, minHeight: number, lineHeight: number): number {
  const lines = value.split("\n").length;
  return clampEditorHeight(lines * lineHeight + EDITOR_PADDING * 2, minHeight);
}
