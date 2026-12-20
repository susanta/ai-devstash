"use client";

import { useId, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Star } from "lucide-react";

import { CollectionGrid } from "@/components/collections/CollectionCard";
import { CollectionItemGroups } from "@/components/collections/CollectionItemGroups";
import { ItemGrid } from "@/components/items/ItemGrid";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { FavoriteCollection } from "@/lib/db/collections";
import type { DashboardItem } from "@/lib/db/items";
import {
  FAVORITES_SORTS,
  FAVORITES_SORT_LABELS,
  FAVORITES_SORT_PARAM,
  type FavoritesSort,
  getFavoritesSortHref,
  parseFavoritesSort,
  sortFavoriteCollections,
  sortFavoriteItems,
} from "@/lib/favorites-sort";

function pluralize(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

export function FavoritesHeader({ children }: { children: React.ReactNode }) {
  return (
    <header className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
        <Star className="size-4 fill-note text-note" />
      </span>
      {children}
    </header>
  );
}

function SectionHeading({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="flex items-center gap-2 text-lg font-semibold">
      {title}
      <span className="font-mono text-xs font-normal text-muted-foreground">{count}</span>
    </h2>
  );
}

interface SortSelectProps {
  value: FavoritesSort;
  onChange: (sort: FavoritesSort) => void;
}

function SortSelect({ value, onChange }: SortSelectProps) {
  const id = useId();

  return (
    <div className="flex shrink-0 items-center gap-2">
      <Label htmlFor={id} className="hidden text-muted-foreground sm:inline">
        Sort by
      </Label>
      <Select
        value={value}
        items={FAVORITES_SORTS.map((sort) => ({ value: sort, label: FAVORITES_SORT_LABELS[sort] }))}
        onValueChange={(next) => {
          if (next !== null && next !== value) onChange(next);
        }}
      >
        <SelectTrigger id={id} aria-label="Sort favorites by" className="w-24">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {FAVORITES_SORTS.map((sort) => (
            <SelectItem key={sort} value={sort}>
              {FAVORITES_SORT_LABELS[sort]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

interface FavoritesViewProps {
  collections: FavoriteCollection[];
  items: DashboardItem[];
}

/** /favorites header, sort control and lists, sorted in the browser; the sort lives in `?sort=`. */
export function FavoritesView({ collections, items }: FavoritesViewProps) {
  const pathname = usePathname();
  const sort = parseFavoritesSort(useSearchParams().get(FAVORITES_SORT_PARAM));

  const sortedCollections = useMemo(() => sortFavoriteCollections(collections, sort), [collections, sort]);
  const sortedItems = useMemo(() => sortFavoriteItems(items, sort), [items, sort]);

  // pushState updates useSearchParams without a server request, and the back button restores the sort.
  const changeSort = (next: FavoritesSort) => {
    window.history.pushState(null, "", getFavoritesSortHref(pathname, next));
  };

  const isEmpty = collections.length === 0 && items.length === 0;

  return (
    <>
      <FavoritesHeader>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Favorites</h1>
          <p className="text-sm text-muted-foreground">
            {pluralize(collections.length, "collection")} · {pluralize(items.length, "item")}
          </p>
        </div>
        {!isEmpty && <SortSelect value={sort} onChange={changeSort} />}
      </FavoritesHeader>

      {isEmpty && (
        <p className="text-muted-foreground">
          No favorites yet. Star an item or a collection to find it here quickly.
        </p>
      )}

      {collections.length > 0 && (
        <section className="space-y-4">
          <SectionHeading title="Collections" count={collections.length} />
          <CollectionGrid collections={sortedCollections} />
        </section>
      )}

      {items.length > 0 && (
        <section className="space-y-4">
          <SectionHeading title="Items" count={items.length} />
          {/* Type groups items under type headings; Name and Date show one list in that order. */}
          {sort === "type" ? (
            <CollectionItemGroups items={sortedItems} headingLevel="h3" />
          ) : (
            <ItemGrid items={sortedItems} emptyMessage="No favorite items yet." />
          )}
        </section>
      )}
    </>
  );
}
