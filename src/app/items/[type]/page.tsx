import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import { ProUpgradePrompt } from "@/components/billing/ProUpgradePrompt";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { FileItemList, FileItemListSkeleton } from "@/components/items/FileItemList";
import { ItemGrid, ItemGridSkeleton } from "@/components/items/ItemGrid";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { PaginationControls } from "@/components/shared/PaginationControls";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getSessionUserId } from "@/lib/auth/session";
import { canAccessItemType } from "@/lib/billing/usage-limits";
import { getItemTypeLabel, getItemTypeNameFromSlug, isCreatableItemType } from "@/lib/constants/item-types";
import { ITEMS_PER_PAGE } from "@/lib/constants/pagination";
import { getItemsByType, getItemTypeBySlug } from "@/lib/db/items";
import { getPageHref, getPageRange, getTotalPages, parsePageParam } from "@/lib/pagination";

const SKELETON_CARD_COUNT = 6;

async function ItemsContent({ slug, page }: { slug: string; page: number }) {
  const userId = await getSessionUserId();
  if (!userId) redirect(SIGN_IN_PATH);

  const itemType = await getItemTypeBySlug(userId, slug);
  if (!itemType) notFound();

  // Files and images are Pro-only: free users get an upgrade page and no items are loaded.
  if (!(await canAccessItemType(userId, itemType.name))) {
    return <ProUpgradePrompt typeName={itemType.name} />;
  }

  const pathname = `/items/${slug}`;
  const { rows: items, totalCount } = await getItemsByType(
    userId,
    itemType.id,
    getPageRange(page, ITEMS_PER_PAGE),
  );
  const totalPages = getTotalPages(totalCount, ITEMS_PER_PAGE);
  // A page past the end (e.g. after deleting the last item on it) goes to the last page.
  if (page > totalPages) redirect(getPageHref(pathname, totalPages));

  const label = getItemTypeLabel(itemType.name);
  // Custom types can't be created from the dialog yet, so they get no add button.
  const creatableType = isCreatableItemType(itemType.name) ? itemType.name : null;

  return (
    <>
      <header className="flex items-center gap-3">
        <TypeIcon typeName={itemType.name} size="md" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{label}</h1>
          <p className="text-sm text-muted-foreground">
            {totalCount} {totalCount === 1 ? "item" : "items"}
          </p>
        </div>
        {creatableType && (
          <NewItemDialog defaultType={creatableType} triggerLabel={`Add ${creatableType}`} />
        )}
      </header>
      {items.length === 0 ? (
        <p className="text-muted-foreground">No {label.toLowerCase()} yet.</p>
      ) : itemType.name === "file" ? (
        <FileItemList items={items} />
      ) : (
        <ItemGrid items={items} emptyMessage={`No ${label.toLowerCase()} yet.`} />
      )}
      <PaginationControls pathname={pathname} currentPage={page} totalPages={totalPages} />
    </>
  );
}

function ItemsListSkeleton({ typeName }: { typeName: string | null }) {
  if (typeName === "file") return <FileItemListSkeleton count={SKELETON_CARD_COUNT} />;
  return <ItemGridSkeleton count={SKELETON_CARD_COUNT} gallery={typeName === "image"} />;
}

function ItemsContentSkeleton({ typeName }: { typeName: string | null }) {
  return (
    <>
      <header className="flex items-center gap-3">
        <Skeleton className="size-8" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-16" />
        </div>
      </header>
      <ItemsListSkeleton typeName={typeName} />
    </>
  );
}

// Reads the slug and page inside Suspense (Cache Components) so the inner fallback can match the type's layout.
async function ItemsSection({ params, searchParams }: PageProps<"/items/[type]">) {
  const [{ type: slug }, { page }] = await Promise.all([params, searchParams]);

  return (
    <Suspense fallback={<ItemsContentSkeleton typeName={getItemTypeNameFromSlug(slug)} />}>
      <ItemsContent slug={slug} page={parsePageParam(page)} />
    </Suspense>
  );
}

export default function ItemsPage({ params, searchParams }: PageProps<"/items/[type]">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<ItemsContentSkeleton typeName={null} />}>
        <ItemsSection params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
