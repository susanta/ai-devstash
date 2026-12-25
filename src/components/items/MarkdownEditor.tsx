"use client";

import { useState } from "react";

import { EditorCopyButton } from "@/components/items/EditorCopyButton";
import { EditorFrame } from "@/components/items/EditorFrame";
import { EditorTabs, type EditorTab } from "@/components/items/EditorTabs";
import { MarkdownPreview } from "@/components/items/MarkdownPreview";
import { useEditorTabIds } from "@/hooks/use-editor-tab-ids";

type Tab = "write" | "preview";

const EDIT_TABS: readonly EditorTab<Tab>[] = [
  { value: "write", label: "Write" },
  { value: "preview", label: "Preview" },
];
const DISPLAY_TABS: readonly EditorTab<Tab>[] = [{ value: "preview", label: "Preview" }];

interface MarkdownEditorProps {
  value: string;
  /** Without `onChange` the editor is display only and shows just the preview. */
  onChange?: (value: string) => void;
  readOnly?: boolean;
  /** Form field name; the Write textarea posts under it. */
  name?: string;
  /** Id for the Write textarea, so a form label can point at it. */
  id?: string;
  ariaLabel?: string;
  ariaDescribedBy?: string;
  invalid?: boolean;
  className?: string;
}

/** Markdown editor with Write/Preview tabs; display mode shows only the preview. */
export function MarkdownEditor({
  value,
  onChange,
  readOnly = false,
  name,
  id,
  ariaLabel = "Markdown",
  ariaDescribedBy,
  invalid = false,
  className,
}: MarkdownEditorProps) {
  const { tabId, panelId } = useEditorTabIds();
  const isDisplay = !onChange;
  const [tab, setTab] = useState<Tab>(isDisplay ? "preview" : "write");
  const activeTab: Tab = isDisplay ? "preview" : tab;

  return (
    <EditorFrame
      invalid={invalid}
      className={className}
      header={
        <>
          <EditorTabs
            tabs={isDisplay ? DISPLAY_TABS : EDIT_TABS}
            active={activeTab}
            onSelect={isDisplay ? undefined : setTab}
            ariaLabel={ariaLabel}
            tabId={tabId}
            panelId={() => panelId()}
          />
          <EditorCopyButton value={value} label="Copy markdown" />
        </>
      }
    >
      <div role="tabpanel" id={panelId()} aria-labelledby={tabId(activeTab)}>
        {activeTab === "write" ? (
          <textarea
            id={id}
            name={name}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            readOnly={readOnly}
            aria-label={ariaLabel}
            aria-invalid={invalid || undefined}
            aria-describedby={ariaDescribedBy}
            placeholder="Write markdown…"
            spellCheck
            className="scrollbar-editor block field-sizing-content max-h-100 min-h-40 w-full resize-none bg-transparent p-3 font-mono text-xs leading-relaxed text-neutral-100 outline-none placeholder:text-neutral-500"
          />
        ) : (
          <div className="scrollbar-editor max-h-100 overflow-y-auto p-4">
            <MarkdownPreview value={value} />
            {name && <input type="hidden" name={name} value={value} />}
          </div>
        )}
      </div>
    </EditorFrame>
  );
}
