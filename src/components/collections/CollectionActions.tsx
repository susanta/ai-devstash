"use client";

import { Pencil, Star, Trash2 } from "lucide-react";
import { useState } from "react";

import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog";
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog";
import { Button } from "@/components/ui/button";
import type { CollectionDetail } from "@/lib/db/collections";
import { cn } from "@/lib/utils";

/** The collection page header's Favorite (display only for now), Edit and Delete buttons. */
export function CollectionActions({ collection }: { collection: CollectionDetail }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex shrink-0 items-center gap-1">
      <Button
        variant="ghost"
        size="icon-sm"
        disabled
        aria-pressed={collection.isFavorite}
        aria-label={collection.isFavorite ? "Favorite" : "Not a favorite"}
      >
        <Star className={cn(collection.isFavorite && "fill-note text-note")} />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Edit collection" onClick={() => setEditOpen(true)}>
        <Pencil />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label="Delete collection" onClick={() => setDeleteOpen(true)}>
        <Trash2 />
      </Button>

      <EditCollectionDialog collection={collection} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteCollectionDialog
        collection={collection}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        redirectTo="/collections"
      />
    </div>
  );
}
