import Link from "next/link";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { ITEM_TYPE_RING_COLORS } from "@/lib/constants/item-types";
import { getItemTypeById } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import type { MockCollection } from "@/lib/mock-data";

interface RecentCollectionsProps {
  collections: MockCollection[];
}

function CollectionCard({ collection }: { collection: MockCollection }) {
  const primaryType = getItemTypeById(collection.typeIds[0]);

  return (
    <Link href={`/collections/${collection.id}`}>
      <Card
        className={cn(
          "h-full px-4 transition-shadow",
          primaryType && ITEM_TYPE_RING_COLORS[primaryType.name]
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium">{collection.name}</h3>
          {collection.isFavorite && (
            <Star className="size-4 shrink-0 fill-note text-note" />
          )}
        </div>
        <p className="line-clamp-2 flex-1 text-muted-foreground">
          {collection.description}
        </p>
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            {collection.typeIds.map((typeId) => {
              const type = getItemTypeById(typeId);
              return type ? <TypeIcon key={typeId} typeName={type.name} /> : null;
            })}
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            {collection.itemCount} items
          </span>
        </div>
      </Card>
    </Link>
  );
}

export function RecentCollections({ collections }: RecentCollectionsProps) {
  return (
    <section>
      <SectionHeader title="Recent Collections" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {collections.map((collection) => (
          <CollectionCard key={collection.id} collection={collection} />
        ))}
      </div>
    </section>
  );
}
