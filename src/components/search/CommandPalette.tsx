"use client";

import { Folder } from "lucide-react";

import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { pluralize } from "@/lib/format";
import { searchFilter } from "@/lib/search";
import type { SearchCollection, SearchData, SearchItem } from "@/types/search";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: SearchData | null;
  error: string | null;
  isLoading: boolean;
  onRetry: () => void;
  onSelectItem: (item: SearchItem) => void;
  onSelectCollection: (collection: SearchCollection) => void;
}

/** The Cmd/Ctrl+K dialog: fuzzy search over the user's items and collections, filtered in the browser. */
export function CommandPalette({
  open,
  onOpenChange,
  data,
  error,
  isLoading,
  onRetry,
  onSelectItem,
  onSelectCollection,
}: CommandPaletteProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-1/4 translate-y-0 overflow-hidden p-0 sm:max-w-lg" showCloseButton={false}>
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Search your items and collections.</DialogDescription>
        <Command filter={searchFilter} loop>
          <CommandInput placeholder="Search items and collections..." autoFocus />
          <CommandList className="max-h-96">
            {data ? (
              <SearchResults data={data} onSelectItem={onSelectItem} onSelectCollection={onSelectCollection} />
            ) : (
              <SearchStatus error={error} isLoading={isLoading} onRetry={onRetry} />
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}

function SearchResults({
  data,
  onSelectItem,
  onSelectCollection,
}: Pick<CommandPaletteProps, "onSelectItem" | "onSelectCollection"> & { data: SearchData }) {
  return (
    <>
      <CommandEmpty>No results found.</CommandEmpty>
      {data.items.length > 0 && (
        <CommandGroup heading="Items">
          {data.items.map((item) => (
            <CommandItem
              key={item.id}
              value={`item:${item.id}`}
              keywords={[item.title, item.typeName, item.preview ?? ""]}
              onSelect={() => onSelectItem(item)}
            >
              <TypeIcon typeName={item.typeName} />
              <div className="min-w-0 flex-1">
                <p className="truncate">{item.title}</p>
                {item.preview && <p className="truncate text-xs text-muted-foreground">{item.preview}</p>}
              </div>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {data.items.length > 0 && data.collections.length > 0 && <CommandSeparator />}
      {data.collections.length > 0 && (
        <CommandGroup heading="Collections">
          {data.collections.map((collection) => (
            <CommandItem
              key={collection.id}
              value={`collection:${collection.id}`}
              keywords={[collection.name]}
              onSelect={() => onSelectCollection(collection)}
            >
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted">
                <Folder className="size-3.5 text-muted-foreground" />
              </span>
              <span className="min-w-0 flex-1 truncate">{collection.name}</span>
              <CommandShortcut className="shrink-0 font-mono tracking-normal">
                {pluralize(collection.itemCount, "item")}
              </CommandShortcut>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
    </>
  );
}

function SearchStatus({ error, isLoading, onRetry }: Pick<CommandPaletteProps, "error" | "isLoading" | "onRetry">) {
  if (isLoading) return <p className="py-6 text-center text-sm text-muted-foreground">Loading…</p>;
  return (
    <div className="flex flex-col items-center gap-2 py-6 text-sm text-muted-foreground">
      <p>{error ?? "Could not load search."}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
