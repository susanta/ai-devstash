"use client";

import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import { useContext, useState } from "react";

import { EditorCopyButton } from "@/components/items/EditorCopyButton";
import { EditorPreferencesContext } from "@/components/settings/EditorPreferencesProvider";
import { Skeleton } from "@/components/ui/skeleton";
import { DEFAULT_EDITOR_PREFERENCES, getEditorLineHeight } from "@/lib/editor-preferences";
import { defineEditorThemes, EDITOR_THEME_CONFIGS } from "@/lib/editor-themes";
import { ignoreMonacoCancellationLogs } from "@/lib/monaco-console";
import { getMonacoLanguage } from "@/lib/monaco-language";
import { cn } from "@/lib/utils";

const MAX_HEIGHT = 400;
const EDIT_MIN_HEIGHT = 160;
const PADDING = 12;

interface CodeEditorProps {
  value: string;
  /** Free-text language from the item; shown in the header and mapped to Monaco's id. */
  language: string | null;
  /** Without `onChange` the editor is display only. */
  onChange?: (value: string) => void;
  readOnly?: boolean;
  /** Mirrors the value into a hidden input so the editor can post with a form. */
  name?: string;
  ariaLabel?: string;
  invalid?: boolean;
  className?: string;
}

const handleBeforeMount: BeforeMount = (monaco) => {
  // Monaco's Safari clipboard workaround logs harmless "ERR Canceled" errors on every tap.
  ignoreMonacoCancellationLogs();
  defineEditorThemes(monaco);
};

/** Height before Monaco reports its own, so the editor doesn't jump on load. */
function estimateHeight(value: string, minHeight: number, lineHeight: number): number {
  const lines = value.split("\n").length;
  return Math.min(Math.max(lines * lineHeight + PADDING * 2, minHeight), MAX_HEIGHT);
}

function WindowDots() {
  return (
    <div className="flex items-center gap-1.5" aria-hidden>
      <span className="size-3 rounded-full bg-[#ff5f57]" />
      <span className="size-3 rounded-full bg-[#febc2e]" />
      <span className="size-3 rounded-full bg-[#28c840]" />
    </div>
  );
}

/** Monaco code editor in a macOS-style window, with language label and copy button. */
export function CodeEditor({
  value,
  language,
  onChange,
  readOnly = false,
  name,
  ariaLabel = "Code",
  invalid = false,
  className,
}: CodeEditorProps) {
  // Falls back to the defaults outside the app shell's provider.
  const preferences = useContext(EditorPreferencesContext)?.preferences ?? DEFAULT_EDITOR_PREFERENCES;
  const theme = EDITOR_THEME_CONFIGS[preferences.theme];
  const lineHeight = getEditorLineHeight(preferences.fontSize);
  const isDisplay = !onChange;
  const minHeight = isDisplay ? 0 : EDIT_MIN_HEIGHT;
  const [height, setHeight] = useState(() => estimateHeight(value, minHeight, lineHeight));

  const handleMount: OnMount = (editor) => {
    const resize = () =>
      setHeight(Math.min(Math.max(editor.getContentHeight(), minHeight), MAX_HEIGHT));
    editor.onDidContentSizeChange(resize);
    resize();
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border",
        theme.bodyClassName,
        invalid && "border-destructive ring-3 ring-destructive/20",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2",
          theme.headerClassName,
        )}
      >
        <WindowDots />
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-neutral-400">{language?.trim() || "text"}</span>
          <EditorCopyButton value={value} label="Copy code" />
        </div>
      </div>
      <Editor
        height={height}
        value={value}
        language={getMonacoLanguage(language)}
        theme={theme.monacoName}
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        onChange={(next) => onChange?.(next ?? "")}
        loading={<Skeleton className="m-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] bg-white/5" />}
        options={{
          readOnly: isDisplay || readOnly,
          domReadOnly: isDisplay || readOnly,
          ariaLabel,
          fontSize: preferences.fontSize,
          lineHeight,
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          padding: { top: PADDING, bottom: PADDING },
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
        }}
      />
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}
