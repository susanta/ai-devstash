"use client";

import { ExternalLink } from "lucide-react";

import { CodeEditor } from "@/components/items/CodeEditor";
import { ItemFileContent } from "@/components/items/ItemFileContent";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { PromptContentView } from "@/components/items/PromptContentView";
import { getItemTypeFields } from "@/lib/constants/item-types";
import { isSafeHttpUrl } from "@/lib/url";
import { isExplainableItemType } from "@/lib/validations/ai";
import type { ItemDetail } from "@/types/item";

export interface ItemContentProps {
  item: ItemDetail;
  /** Called with the updated item when content changes from the read view (an optimized prompt). */
  onContentSaved?: (item: ItemDetail) => void;
}

/** A link's URL; only http(s) URLs become links, anything else shows as plain text. */
function ItemUrlContent({ url }: { url: string }) {
  if (!isSafeHttpUrl(url)) {
    return <p className="rounded-lg border bg-background px-4 py-3 font-mono text-xs break-all">{url}</p>;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 rounded-lg border bg-background px-4 py-3 text-link break-all hover:underline"
    >
      <ExternalLink className="size-4 shrink-0" />
      {url}
    </a>
  );
}

/** The item's content in the drawer read view: URL, file, code editor, prompt view or Markdown. */
export function ItemContent({ item, onContentSaved }: ItemContentProps) {
  if (item.contentType === "URL" && item.url) return <ItemUrlContent url={item.url} />;
  if (item.contentType === "FILE" && item.fileName) return <ItemFileContent item={item} />;
  if (!item.content) return null;

  if (getItemTypeFields(item.typeName).language) {
    return (
      <CodeEditor
        key={`${item.id}-${item.updatedAt}`}
        value={item.content}
        language={item.language}
        ariaLabel={`${item.title} content`}
        explain={
          isExplainableItemType(item.typeName)
            ? { typeName: item.typeName, title: item.title, language: item.language, content: item.content }
            : undefined
        }
      />
    );
  }
  if (item.typeName === "prompt") {
    return (
      <PromptContentView
        key={`${item.id}-${item.updatedAt}`}
        item={{ ...item, content: item.content }}
        onSaved={onContentSaved}
      />
    );
  }
  return <MarkdownEditor value={item.content} ariaLabel={`${item.title} content`} />;
}
