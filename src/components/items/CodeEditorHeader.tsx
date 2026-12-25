"use client";

import { CodeExplainButton } from "@/components/items/CodeExplainButton";
import { EditorCopyButton } from "@/components/items/EditorCopyButton";
import { EditorTabs, type EditorTab } from "@/components/items/EditorTabs";
import type { ExplainCodeInputValues } from "@/lib/validations/ai";

export type CodeEditorView = "code" | "explain";

const VIEW_TABS: readonly EditorTab<CodeEditorView>[] = [
  { value: "code", label: "Code" },
  { value: "explain", label: "Explain" },
];

function WindowDots() {
  return (
    <div className="flex items-center gap-1.5" aria-hidden>
      <span className="size-3 rounded-full bg-[#ff5f57]" />
      <span className="size-3 rounded-full bg-[#febc2e]" />
      <span className="size-3 rounded-full bg-[#28c840]" />
    </div>
  );
}

interface CodeEditorHeaderProps {
  value: string;
  language: string | null;
  ariaLabel: string;
  /** Code/Explain tabs show once there's an explanation. */
  showTabs: boolean;
  activeView: CodeEditorView;
  onSelectView: (view: CodeEditorView) => void;
  tabId: (view: CodeEditorView) => string;
  panelId: (view: CodeEditorView) => string;
  explain?: ExplainCodeInputValues;
  onExplained: (explanation: string) => void;
}

/** macOS-style window dots, optional Code/Explain tabs, the language label, Explain and Copy. */
export function CodeEditorHeader({
  value,
  language,
  ariaLabel,
  showTabs,
  activeView,
  onSelectView,
  tabId,
  panelId,
  explain,
  onExplained,
}: CodeEditorHeaderProps) {
  return (
    <>
      <div className="flex items-center gap-3">
        <WindowDots />
        {showTabs && (
          <EditorTabs
            tabs={VIEW_TABS}
            active={activeView}
            onSelect={onSelectView}
            ariaLabel={`${ariaLabel} views`}
            tabId={tabId}
            panelId={panelId}
          />
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs text-neutral-400">{language?.trim() || "text"}</span>
        {explain && <CodeExplainButton input={explain} onExplained={onExplained} />}
        <EditorCopyButton value={value} label="Copy code" />
      </div>
    </>
  );
}
