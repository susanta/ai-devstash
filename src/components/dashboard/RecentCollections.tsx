import { CollectionGrid, CollectionGridSkeleton } from "@/components/collections/CollectionCard";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import type { CollectionSummary } from "@/lib/db/collections";

interface RecentCollectionsProps {
  collections: CollectionSummary[];
}

export function RecentCollections({ collections }: RecentCollectionsProps) {
  return (
    <section>
      <SectionHeader title="Recent Collections" />
      {collections.length === 0 ? (
        <p className="text-muted-foreground">No collections yet.</p>
      ) : (
        <CollectionGrid collections={collections} />
      )}
    </section>
  );
}

export function RecentCollectionsSkeleton({ count }: { count: number }) {
  return (
    <section>
      <SectionHeader title="Recent Collections" />
      <CollectionGridSkeleton count={count} />
    </section>
  );
}
