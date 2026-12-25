"use client";

import Editor, { type BeforeMount } from "@monaco-editor/react";
import { useContext, useState } from "react";

import { CodeEditorHeader, type CodeEditorView } from "@/components/items/CodeEditorHeader";
import { EditorFrame } from "@/components/items/EditorFrame";
import { MarkdownPreview } from "@/components/items/MarkdownPreview";
import { EditorPreferencesContext } from "@/components/settings/EditorPreferencesProvider";
import { Skeleton } from "@/components/ui/skeleton";
import { useEditorAutoHeight } from "@/hooks/use-editor-auto-height";
import { useEditorTabIds } from "@/hooks/use-editor-tab-ids";
import { DEFAULT_EDITOR_PREFERENCES, getEditorLineHeight } from "@/lib/editor-preferences";
import { defineEditorThemes, EDITOR_THEME_CONFIGS } from "@/lib/editor-themes";
import { ignoreMonacoCancellationLogs } from "@/lib/monaco-console";
import { getMonacoLanguage } from "@/lib/monaco-language";
import { getMonacoOptions } from "@/lib/monaco-options";
import { cn } from "@/lib/utils";
import type { ExplainCodeInputValues } from "@/lib/validations/ai";

const EDIT_MIN_HEIGHT = 160;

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
  /** Adds the AI "Explain" button and Code/Explain tabs (drawer read view only). */
  explain?: ExplainCodeInputValues;
}

const handleBeforeMount: BeforeMount = (monaco) => {
  // Monaco's Safari clipboard workaround logs harmless "ERR Canceled" errors on every tap.
  ignoreMonacoCancellationLogs();
  defineEditorThemes(monaco);
};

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
  explain,
}: CodeEditorProps) {
  const { tabId, panelId } = useEditorTabIds();
  const [explanation, setExplanation] = useState<string | null>(null);
  const [view, setView] = useState<CodeEditorView>("code");
  const showTabs = explanation !== null;
  const activeView: CodeEditorView = showTabs ? view : "code";

  // Falls back to the defaults outside the app shell's provider.
  const preferences = useContext(EditorPreferencesContext)?.preferences ?? DEFAULT_EDITOR_PREFERENCES;
  const theme = EDITOR_THEME_CONFIGS[preferences.theme];
  const isDisplay = !onChange;
  const { height, handleMount } = useEditorAutoHeight(
    value,
    isDisplay ? 0 : EDIT_MIN_HEIGHT,
    getEditorLineHeight(preferences.fontSize),
  );

  return (
    <EditorFrame
      invalid={invalid}
      className={className}
      bodyClassName={theme.bodyClassName}
      headerClassName={cn("px-3 py-2", theme.headerClassName)}
      header={
        <CodeEditorHeader
          value={value}
          language={language}
          ariaLabel={ariaLabel}
          showTabs={showTabs}
          activeView={activeView}
          onSelectView={setView}
          tabId={tabId}
          panelId={panelId}
          explain={explain}
          onExplained={(text) => {
            setExplanation(text);
            setView("explain");
          }}
        />
      }
    >
      <div
        {...(showTabs && { role: "tabpanel", id: panelId("code"), "aria-labelledby": tabId("code") })}
        hidden={activeView !== "code"}
      >
        <Editor
          height={height}
          value={value}
          language={getMonacoLanguage(language)}
          theme={theme.monacoName}
          beforeMount={handleBeforeMount}
          onMount={handleMount}
          onChange={(next) => onChange?.(next ?? "")}
          loading={<Skeleton className="m-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] bg-white/5" />}
          options={getMonacoOptions(preferences, { isDisplay, readOnly, ariaLabel })}
        />
      </div>
      {showTabs && activeView === "explain" && (
        <div
          role="tabpanel"
          id={panelId("explain")}
          aria-labelledby={tabId("explain")}
          className="scrollbar-editor max-h-100 overflow-y-auto p-4"
        >
          <MarkdownPreview value={explanation} />
        </div>
      )}
      {name && <input type="hidden" name={name} value={value} />}
    </EditorFrame>
  );
}
