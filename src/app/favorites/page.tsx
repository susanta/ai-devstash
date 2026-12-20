import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Star } from "lucide-react";

import { CollectionGrid, CollectionGridSkeleton } from "@/components/collections/CollectionCard";
import { CollectionItemGroups, CollectionItemGroupsSkeleton } from "@/components/collections/CollectionItemGroups";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { ITEMS_PER_PAGE } from "@/lib/constants/pagination";
import { getFavoriteCollections } from "@/lib/db/collections";
import { getFavoriteItems } from "@/lib/db/items";
import { getPageHref, getPageRange, getTotalPages, parsePageParam } from "@/lib/pagination";

const PATHNAME = "/favorites";
const SKELETON_COLLECTION_COUNT = 3;

function pluralize(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

function FavoritesHeader({ children }: { children: React.ReactNode }) {
  return (
    <header className="flex items-center gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
        <Star className="size-4 fill-note text-note" />
      </span>
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-semibold tracking-tight">Favorites</h1>
        {children}
      </div>
    </header>
  );
}

function SectionHeading({ title, count }: { title: string; count: number }) {
  return (
    <h2 className="flex items-center gap-2 text-lg font-semibold">
      {title}
      <span className="font-mono text-xs font-normal text-muted-foreground">{count}</span>
    </h2>
  );
}

async function FavoritesContent({ page }: { page: number }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const [collections, { rows: items, totalCount: itemCount }] = await Promise.all([
    getFavoriteCollections(userId),
    getFavoriteItems(userId, getPageRange(page, ITEMS_PER_PAGE)),
  ]);
  const totalPages = getTotalPages(itemCount, ITEMS_PER_PAGE);
  // A page past the end (e.g. after unfavoriting the last item on it) goes to the last page.
  if (page > totalPages) redirect(getPageHref(PATHNAME, totalPages));

  const isEmpty = collections.length === 0 && itemCount === 0;

  return (
    <>
      <FavoritesHeader>
        <p className="text-sm text-muted-foreground">
          {pluralize(collections.length, "collection")} · {pluralize(itemCount, "item")}
        </p>
      </FavoritesHeader>

      {isEmpty && (
        <p className="text-muted-foreground">
          No favorites yet. Star an item or a collection to find it here quickly.
        </p>
      )}

      {/* Collections are few and unpaged, so they only show above the first page of items. */}
      {page === 1 && collections.length > 0 && (
        <section className="space-y-4">
          <SectionHeading title="Collections" count={collections.length} />
          <CollectionGrid collections={collections} />
        </section>
      )}

      {itemCount > 0 && (
        <section className="space-y-4">
          <SectionHeading title="Items" count={itemCount} />
          <CollectionItemGroups items={items} headingLevel="h3" />
          <PaginationControls pathname={PATHNAME} currentPage={page} totalPages={totalPages} />
        </section>
      )}
    </>
  );
}

function FavoritesContentSkeleton() {
  return (
    <>
      <FavoritesHeader>
        <Skeleton className="mt-1 h-4 w-40" />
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

// Reads the page inside Suspense (Cache Components require dynamic search params there).
async function FavoritesSection({ searchParams }: { searchParams: PageProps<"/favorites">["searchParams"] }) {
  const { page } = await searchParams;
  return <FavoritesContent page={parsePageParam(page)} />;
}

export default function FavoritesPage({ searchParams }: PageProps<"/favorites">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<FavoritesContentSkeleton />}>
        <FavoritesSection searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
