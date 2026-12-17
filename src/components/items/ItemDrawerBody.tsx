"use client";

import { Copy, ExternalLink, File, Folder } from "lucide-react";
import type { ReactNode } from "react";

import { TagList } from "@/components/dashboard/TagList";
import { CodeEditor } from "@/components/items/CodeEditor";
import { Button } from "@/components/ui/button";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { copyToClipboard } from "@/lib/clipboard";
import { getItemTypeFields } from "@/lib/constants/item-types";
import { isSafeHttpUrl } from "@/lib/url";
import type { ItemDetail } from "@/types/item";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

function TextContent({ content, language }: { content: string; language: string | null }) {
  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <div className="flex items-center justify-between border-b px-4 py-2">
        <span className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
          {language ?? "Text"}
        </span>
        <Button variant="ghost" size="xs" onClick={() => copyToClipboard(content)}>
          <Copy />
          Copy
        </Button>
      </div>
      <pre className="max-h-[50vh] overflow-auto p-4 font-mono text-xs leading-relaxed">
        <code>{content}</code>
      </pre>
    </div>
  );
}

function ItemContent({ item }: { item: ItemDetail }) {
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
    return (
      <div className="flex items-center gap-3 rounded-lg border bg-background px-4 py-3">
        <File className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate">{item.fileName}</span>
        {item.fileSize !== null && (
          <span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(item.fileSize)}</span>
        )}
      </div>
    );
  }
  if (item.content) {
    if (getItemTypeFields(item.typeName).language) {
      return <CodeEditor value={item.content} language={item.language} ariaLabel={`${item.title} content`} />;
    }
    return <TextContent content={item.content} language={item.language} />;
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

export function ItemDrawerBody({ item }: { item: ItemDetail }) {
  return (
    <div className="flex flex-col gap-6 p-6">
      <header className="space-y-1">
        <SheetTitle className="text-xl font-semibold">{item.title}</SheetTitle>
        {item.description && <SheetDescription>{item.description}</SheetDescription>}
      </header>

      <ItemContent item={item} />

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
