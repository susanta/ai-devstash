"use client";

import { useId, useState } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { EditorCopyButton } from "@/components/items/EditorCopyButton";
import { cn } from "@/lib/utils";

type Tab = "write" | "preview";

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

/** Links leave the app in a new tab; react-markdown's default URL check already drops unsafe schemes. */
const MARKDOWN_COMPONENTS: Components = {
  a: ({ href, title, children }) => (
    <a href={href} title={title} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

/**
 * Typography plugin `prose` with the `markdown-preview` colour theme (globals.css), plus
 * tweaks prose doesn't cover: no backticks around inline code, distinct h5/h6, a header
 * background on tables, an accented blockquote and plain task lists.
 */
const PREVIEW_CLASSES = [
  "markdown-preview prose prose-sm max-w-none break-words",
  "prose-headings:tracking-tight prose-h1:border-b prose-h1:border-white/10 prose-h1:pb-1.5",
  "prose-h2:border-b prose-h2:border-white/10 prose-h2:pb-1",
  "[&_h5]:text-sm [&_h5]:font-semibold [&_h5]:text-neutral-100",
  "[&_h6]:text-xs [&_h6]:font-semibold [&_h6]:tracking-wider [&_h6]:text-neutral-300 [&_h6]:uppercase",
  "prose-a:underline-offset-2 prose-a:hover:text-blue-300",
  "prose-blockquote:bg-white/[0.03] prose-blockquote:py-0.5 prose-blockquote:font-normal prose-blockquote:not-italic",
  "prose-code:rounded prose-code:bg-white/10 prose-code:px-1.5 prose-code:py-0.5 prose-code:font-normal",
  "prose-code:before:content-none prose-code:after:content-none",
  "prose-pre:scrollbar-editor prose-pre:border prose-pre:border-white/10 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
  "prose-th:border prose-th:bg-[#2d2d2d] prose-th:px-3 prose-th:py-1.5 prose-td:border prose-td:px-3",
  "[&_.contains-task-list]:list-none [&_.contains-task-list]:pl-0 [&_.task-list-item_input]:mr-2",
  "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
].join(" ");

export function MarkdownPreview({ value }: { value: string }) {
  if (!value.trim()) {
    return <p className="text-sm text-neutral-500 italic">Nothing to preview.</p>;
  }
  return (
    <div className={PREVIEW_CLASSES}>
      <Markdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
        {value}
      </Markdown>
    </div>
  );
}

interface TabButtonProps {
  id: string;
  panelId: string;
  selected: boolean;
  onSelect?: () => void;
  children: string;
}

/** Tab for the dark editor headers (Markdown Write/Preview, code Code/Explain). */
export function TabButton({ id, panelId, selected, onSelect, children }: TabButtonProps) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-selected={selected}
      aria-controls={panelId}
      tabIndex={selected ? 0 : -1}
      onClick={onSelect}
      className={cn(
        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
        selected ? "bg-white/10 text-neutral-100" : "text-neutral-400 hover:text-neutral-100",
      )}
    >
      {children}
    </button>
  );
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
  const baseId = useId();
  const isDisplay = !onChange;
  const [tab, setTab] = useState<Tab>(isDisplay ? "preview" : "write");
  const activeTab: Tab = isDisplay ? "preview" : tab;
  const tabId = (t: Tab) => `${baseId}-${t}-tab`;
  const panelId = `${baseId}-panel`;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-[#1e1e1e]",
        invalid && "border-destructive ring-3 ring-destructive/20",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#2d2d2d] px-2 py-1.5">
        <div role="tablist" aria-label={ariaLabel} className="flex items-center gap-1">
          {!isDisplay && (
            <TabButton
              id={tabId("write")}
              panelId={panelId}
              selected={activeTab === "write"}
              onSelect={() => setTab("write")}
            >
              Write
            </TabButton>
          )}
          <TabButton
            id={tabId("preview")}
            panelId={panelId}
            selected={activeTab === "preview"}
            onSelect={isDisplay ? undefined : () => setTab("preview")}
          >
            Preview
          </TabButton>
        </div>
        <EditorCopyButton value={value} label="Copy markdown" />
      </div>

      <div role="tabpanel" id={panelId} aria-labelledby={tabId(activeTab)}>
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
    </div>
  );
}
