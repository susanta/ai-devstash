import Link from "next/link";
import { Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { ITEM_TYPE_RING_COLORS } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import type { CollectionSummary } from "@/lib/db/collections";

interface RecentCollectionsProps {
  collections: CollectionSummary[];
}

function CollectionCard({ collection }: { collection: CollectionSummary }) {
  return (
    <Link href={`/collections/${collection.id}`}>
      <Card
        className={cn(
          "h-full px-4 transition-shadow",
          collection.dominantType && ITEM_TYPE_RING_COLORS[collection.dominantType]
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
            {collection.typeNames.map((typeName) => (
              <TypeIcon key={typeName} typeName={typeName} />
            ))}
          </div>
          <span className="font-mono text-xs text-muted-foreground">
            {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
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
      {collections.length === 0 ? (
        <p className="text-muted-foreground">No collections yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {collections.map((collection) => (
            <CollectionCard key={collection.id} collection={collection} />
          ))}
        </div>
      )}
    </section>
  );
}

export function RecentCollectionsSkeleton({ count }: { count: number }) {
  return (
    <section>
      <SectionHeader title="Recent Collections" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: count }, (_, i) => (
          <Card key={i} className="h-full px-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <div className="flex items-center justify-between">
              <Skeleton className="size-6" />
              <Skeleton className="h-4 w-12" />
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
