import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FolderOpen } from "lucide-react";

import { CollectionGrid, CollectionGridSkeleton } from "@/components/collections/CollectionCard";
import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { getCollections } from "@/lib/db/collections";

const SKELETON_CARD_COUNT = 6;

function CollectionsHeader({ children }: { children: React.ReactNode }) {
  return (
    <header className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
        <FolderOpen className="size-4 text-muted-foreground" />
      </span>
      {children}
    </header>
  );
}

async function CollectionsContent() {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const collections = await getCollections(userId);

  return (
    <>
      <CollectionsHeader>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Collections</h1>
          <p className="text-sm text-muted-foreground">
            {collections.length} {collections.length === 1 ? "collection" : "collections"}
          </p>
        </div>
        <NewCollectionDialog triggerClassName="" />
      </CollectionsHeader>
      {collections.length === 0 ? (
        <p className="text-muted-foreground">No collections yet. Create one to group related items.</p>
      ) : (
        <CollectionGrid collections={collections} />
      )}
    </>
  );
}

function CollectionsContentSkeleton() {
  return (
    <>
      <CollectionsHeader>
        <div className="space-y-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-24" />
        </div>
      </CollectionsHeader>
      <CollectionGridSkeleton count={SKELETON_CARD_COUNT} />
    </>
  );
}

export default function CollectionsPage() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<CollectionsContentSkeleton />}>
        <CollectionsContent />
      </Suspense>
    </div>
  );
}
