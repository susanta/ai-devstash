"use client";

import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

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
