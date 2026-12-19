import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FolderOpen } from "lucide-react";

import { CollectionGrid, CollectionGridSkeleton } from "@/components/collections/CollectionCard";
import { NewCollectionDialog } from "@/components/collections/NewCollectionDialog";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { COLLECTIONS_PER_PAGE } from "@/lib/constants/pagination";
import { getCollectionsPage } from "@/lib/db/collections";
import { getPageHref, getPageRange, getTotalPages, parsePageParam } from "@/lib/pagination";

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

const PATHNAME = "/collections";

async function CollectionsContent({ page }: { page: number }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const { rows: collections, totalCount } = await getCollectionsPage(
    userId,
    getPageRange(page, COLLECTIONS_PER_PAGE),
  );
  const totalPages = getTotalPages(totalCount, COLLECTIONS_PER_PAGE);
  // A page past the end (e.g. after deleting the last collection on it) goes to the last page.
  if (page > totalPages) redirect(getPageHref(PATHNAME, totalPages));

  return (
    <>
      <CollectionsHeader>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Collections</h1>
          <p className="text-sm text-muted-foreground">
            {totalCount} {totalCount === 1 ? "collection" : "collections"}
          </p>
        </div>
        <NewCollectionDialog triggerClassName="" />
      </CollectionsHeader>
      {collections.length === 0 ? (
        <p className="text-muted-foreground">No collections yet. Create one to group related items.</p>
      ) : (
        <CollectionGrid collections={collections} />
      )}
      <PaginationControls pathname={PATHNAME} currentPage={page} totalPages={totalPages} />
    </>
  );
}

// Reads the page inside Suspense (Cache Components require dynamic search params there).
async function CollectionsSection({ searchParams }: { searchParams: PageProps<"/collections">["searchParams"] }) {
  const { page } = await searchParams;
  return <CollectionsContent page={parsePageParam(page)} />;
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

export default function CollectionsPage({ searchParams }: PageProps<"/collections">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<CollectionsContentSkeleton />}>
        <CollectionsSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
