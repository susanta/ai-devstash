"use client";

import { ExternalLink, Folder } from "lucide-react";
import type { ReactNode } from "react";

import { TagList } from "@/components/dashboard/TagList";
import { CodeEditor } from "@/components/items/CodeEditor";
import { ItemFileContent } from "@/components/items/ItemFileContent";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { PromptContentView } from "@/components/items/PromptContentView";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { getItemTypeFields } from "@/lib/constants/item-types";
import { isSafeHttpUrl } from "@/lib/url";
import { isExplainableItemType } from "@/lib/validations/ai";
import type { ItemDetail } from "@/types/item";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

interface ItemContentProps {
  item: ItemDetail;
  /** Called with the updated item when content changes from the read view (an optimized prompt). */
  onContentSaved?: (item: ItemDetail) => void;
}

function ItemContent({ item, onContentSaved }: ItemContentProps) {
  if (item.contentType === "URL" && item.url) {
    if (!isSafeHttpUrl(item.url)) {
      return (
        <p className="rounded-lg border bg-background px-4 py-3 font-mono text-xs break-all">
          {item.url}
        </p>
      );
    }
    return (
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 rounded-lg border bg-background px-4 py-3 text-link break-all hover:underline"
      >
        <ExternalLink className="size-4 shrink-0" />
        {item.url}
      </a>
    );
  }
  if (item.contentType === "FILE" && item.fileName) {
    return <ItemFileContent item={item} />;
  }
  if (item.content) {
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
  return null;
}

function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

export function ItemCollectionsSection({ collections }: { collections: ItemDetail["collections"] }) {
  return (
    <DrawerSection title="Collections">
      {collections.length === 0 ? (
        <p className="text-muted-foreground">Not in any collection.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {collections.map((collection) => (
            <li
              key={collection.id}
              className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-1 text-xs"
            >
              <Folder className="size-3.5 text-muted-foreground" />
              {collection.name}
            </li>
          ))}
        </ul>
      )}
    </DrawerSection>
  );
}

/** Dates and type info; `showLanguage` is off in edit mode, where language is an input. */
export function ItemDetailsList({ item, showLanguage = true }: { item: ItemDetail; showLanguage?: boolean }) {
  return (
    <dl className="space-y-3 rounded-lg border p-4">
      <DetailRow label="Created">{DATE_FORMAT.format(new Date(item.createdAt))}</DetailRow>
      <DetailRow label="Updated">{DATE_FORMAT.format(new Date(item.updatedAt))}</DetailRow>
      {showLanguage && item.language && (
        <DetailRow label="Language">
          <span className="font-mono text-xs">{item.language}</span>
        </DetailRow>
      )}
      <DetailRow label="Content type">
        <span className="font-mono text-xs">{item.contentType}</span>
      </DetailRow>
    </dl>
  );
}

export function ItemDrawerBody({ item, onContentSaved }: ItemContentProps) {
  return (
    <div className="flex flex-col gap-6 p-6">
      <header className="space-y-1">
        <SheetTitle className="text-xl font-semibold">{item.title}</SheetTitle>
        {item.description && <SheetDescription>{item.description}</SheetDescription>}
      </header>

      <ItemContent item={item} onContentSaved={onContentSaved} />

      {item.tags.length > 0 && (
        <DrawerSection title="Tags">
          <TagList tags={item.tags} />
        </DrawerSection>
      )}

      <ItemCollectionsSection collections={item.collections} />
      <ItemDetailsList item={item} />
    </div>
  );
}

export function ItemDrawerBodySkeleton() {
  return (
    <div className="flex flex-col gap-6 p-6" aria-busy="true">
      <SheetTitle className="sr-only">Loading item</SheetTitle>
      <div className="space-y-2">
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-full" />
      </div>
      <Skeleton className="h-48 w-full" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-12" />
        <div className="flex gap-2">
          <Skeleton className="h-5 w-16" />
          <Skeleton className="h-5 w-16" />
        </div>
      </div>
      <Skeleton className="h-32 w-full" />
    </div>
  );
}
