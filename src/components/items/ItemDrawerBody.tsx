"use client";

import { Folder } from "lucide-react";
import type { ReactNode } from "react";

import { TagList } from "@/components/dashboard/TagList";
import { ItemContent, type ItemContentProps } from "@/components/items/ItemContent";
import { ItemDetailsList } from "@/components/items/ItemDetailsList";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { ItemDetail } from "@/types/item";

function DrawerSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-medium tracking-wider text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  );
}

function ItemCollectionsSection({ collections }: { collections: ItemDetail["collections"] }) {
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
