import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { Folder, Star } from "lucide-react";

import { ItemGrid, ItemGridSkeleton } from "@/components/items/ItemGrid";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { getCollectionDetail } from "@/lib/db/collections";
import { getItemsByCollection } from "@/lib/db/items";

const SKELETON_CARD_COUNT = 6;

function CollectionIcon() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
      <Folder className="size-4 text-muted-foreground" />
    </span>
  );
}

async function CollectionContent({ id }: { id: string }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const [collection, items] = await Promise.all([
    getCollectionDetail(userId, id),
    getItemsByCollection(userId, id),
  ]);
  if (!collection) notFound();

  return (
    <>
      <header className="flex items-start gap-3">
        <CollectionIcon />
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <span className="truncate">{collection.name}</span>
            {collection.isFavorite && (
              <Star className="size-5 shrink-0 fill-note text-note" aria-label="Favorite" />
            )}
          </h1>
          {collection.description && <p className="text-muted-foreground">{collection.description}</p>}
          <p className="text-sm text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
      </header>
      <ItemGrid items={items} emptyMessage="No items in this collection yet." />
    </>
  );
}

function CollectionContentSkeleton() {
  return (
    <>
      <header className="flex items-start gap-3">
        <CollectionIcon />
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-4 w-16" />
        </div>
      </header>
      <ItemGridSkeleton count={SKELETON_CARD_COUNT} />
    </>
  );
}

// Reads the id inside Suspense (Cache Components require dynamic params there).
async function CollectionSection({ params }: { params: PageProps<"/collections/[id]">["params"] }) {
  const { id } = await params;
  return <CollectionContent id={id} />;
}

export default function CollectionPage({ params }: PageProps<"/collections/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<CollectionContentSkeleton />}>
        <CollectionSection params={params} />
      </Suspense>
    </div>
  );
}
