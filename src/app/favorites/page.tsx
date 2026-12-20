import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { CollectionGridSkeleton } from "@/components/collections/CollectionCard";
import { CollectionItemGroupsSkeleton } from "@/components/collections/CollectionItemGroups";
import { FavoritesHeader, FavoritesView } from "@/components/favorites/FavoritesView";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { getFavoriteCollections } from "@/lib/db/collections";
import { getFavoriteItems } from "@/lib/db/items";

const SKELETON_COLLECTION_COUNT = 3;

// Loads every favorite once; FavoritesView sorts them in the browser.
async function FavoritesContent() {
  // Request-time render: no searchParams are read here, and auth() must not run during prerender.
  await connection();
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const [collections, items] = await Promise.all([getFavoriteCollections(userId), getFavoriteItems(userId)]);

  return <FavoritesView collections={collections} items={items} />;
}

function FavoritesContentSkeleton() {
  return (
    <>
      <FavoritesHeader>
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-8 w-24" />
      </FavoritesHeader>
      <div className="space-y-4">
        <Skeleton className="h-6 w-28" />
        <CollectionGridSkeleton count={SKELETON_COLLECTION_COUNT} />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-6 w-20" />
        <CollectionItemGroupsSkeleton />
      </div>
    </>
  );
}

export default function FavoritesPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<FavoritesContentSkeleton />}>
        <FavoritesContent />
      </Suspense>
    </div>
  );
}
