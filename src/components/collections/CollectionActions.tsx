"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";

import { setCollectionFavorite } from "@/actions/collections";
import { DeleteCollectionDialog } from "@/components/collections/DeleteCollectionDialog";
import { EditCollectionDialog } from "@/components/collections/EditCollectionDialog";
import { FavoriteToggleButton } from "@/components/shared/FavoriteToggleButton";
import { Button } from "@/components/ui/button";
import type { CollectionDetail } from "@/lib/db/collections";

/** The collection page header's Favorite, Edit and Delete buttons. */
export function CollectionActions({ collection }: { collection: CollectionDetail }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="flex shrink-0 items-center gap-1">
      <FavoriteToggleButton
        isFavorite={collection.isFavorite}
        save={(isFavorite) => setCollectionFavorite(collection.id, isFavorite)}
      />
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
