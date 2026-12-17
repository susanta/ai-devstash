"use client";

import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import { Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { copyToClipboard } from "@/lib/clipboard";
import { getMonacoLanguage } from "@/lib/monaco-language";
import { cn } from "@/lib/utils";

const THEME_NAME = "devstash-dark";
const MAX_HEIGHT = 400;
const EDIT_MIN_HEIGHT = 160;
const LINE_HEIGHT = 20;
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

const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(THEME_NAME, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#0a0a0a",
      "editor.lineHighlightBackground": "#ffffff08",
      "editorLineNumber.foreground": "#525252",
      "editorLineNumber.activeForeground": "#a3a3a3",
      "scrollbarSlider.background": "#ffffff1a",
      "scrollbarSlider.hoverBackground": "#ffffff2e",
      "scrollbarSlider.activeBackground": "#ffffff40",
    },
  });
};

/** Height before Monaco reports its own, so the editor doesn't jump on load. */
function estimateHeight(value: string, minHeight: number): number {
  const lines = value.split("\n").length;
  return Math.min(Math.max(lines * LINE_HEIGHT + PADDING * 2, minHeight), MAX_HEIGHT);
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
  const isDisplay = !onChange;
  const minHeight = isDisplay ? 0 : EDIT_MIN_HEIGHT;
  const [height, setHeight] = useState(() => estimateHeight(value, minHeight));

  const handleMount: OnMount = (editor) => {
    const resize = () =>
      setHeight(Math.min(Math.max(editor.getContentHeight(), minHeight), MAX_HEIGHT));
    editor.onDidContentSizeChange(resize);
    resize();
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-neutral-950",
        invalid && "border-destructive ring-3 ring-destructive/20",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-3 py-2">
        <WindowDots />
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-neutral-400">{language?.trim() || "text"}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-neutral-400 hover:text-neutral-100"
            onClick={() => copyToClipboard(value)}
            aria-label="Copy code"
          >
            <Copy />
          </Button>
        </div>
      </div>
      <Editor
        height={height}
        value={value}
        language={getMonacoLanguage(language)}
        theme={THEME_NAME}
        beforeMount={defineTheme}
        onMount={handleMount}
        onChange={(next) => onChange?.(next ?? "")}
        loading={<Skeleton className="m-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] bg-white/5" />}
        options={{
          readOnly: isDisplay || readOnly,
          domReadOnly: isDisplay || readOnly,
          ariaLabel,
          fontSize: 12,
          lineHeight: LINE_HEIGHT,
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          padding: { top: PADDING, bottom: PADDING },
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          wordWrap: "off",
          lineNumbers: isDisplay ? "off" : "on",
          folding: !isDisplay,
          renderLineHighlight: isDisplay ? "none" : "line",
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          contextmenu: !isDisplay,
          automaticLayout: true,
          tabSize: 2,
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
