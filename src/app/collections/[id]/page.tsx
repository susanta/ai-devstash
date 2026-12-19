import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { Folder } from "lucide-react";

import { CollectionActions } from "@/components/collections/CollectionActions";
import { CollectionItemGroups, CollectionItemGroupsSkeleton } from "@/components/collections/CollectionItemGroups";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { ITEMS_PER_PAGE } from "@/lib/constants/pagination";
import { getCollectionDetail } from "@/lib/db/collections";
import { getItemsByCollection } from "@/lib/db/items";
import { getPageHref, getPageRange, getTotalPages, parsePageParam } from "@/lib/pagination";

function CollectionIcon() {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
      <Folder className="size-4 text-muted-foreground" />
    </span>
  );
}

async function CollectionContent({ id, page }: { id: string; page: number }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const [collection, { rows: items, totalCount }] = await Promise.all([
    getCollectionDetail(userId, id),
    getItemsByCollection(userId, id, getPageRange(page, ITEMS_PER_PAGE)),
  ]);
  if (!collection) notFound();

  const pathname = `/collections/${id}`;
  const totalPages = getTotalPages(totalCount, ITEMS_PER_PAGE);
  // A page past the end (e.g. after removing the last item on it) goes to the last page.
  if (page > totalPages) redirect(getPageHref(pathname, totalPages));

  return (
    <>
      <header className="flex items-start gap-3">
        <CollectionIcon />
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">{collection.name}</h1>
          {collection.description && <p className="text-muted-foreground">{collection.description}</p>}
          <p className="text-sm text-muted-foreground">
            {totalCount} {totalCount === 1 ? "item" : "items"}
          </p>
        </div>
        <CollectionActions collection={collection} />
      </header>
      <CollectionItemGroups items={items} />
      <PaginationControls pathname={pathname} currentPage={page} totalPages={totalPages} />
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
      <CollectionItemGroupsSkeleton />
    </>
  );
}

// Reads the id and page inside Suspense (Cache Components require dynamic params there).
async function CollectionSection({ params, searchParams }: PageProps<"/collections/[id]">) {
  const [{ id }, { page }] = await Promise.all([params, searchParams]);
  return <CollectionContent id={id} page={parsePageParam(page)} />;
}

export default function CollectionPage({ params, searchParams }: PageProps<"/collections/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<CollectionContentSkeleton />}>
        <CollectionSection params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
