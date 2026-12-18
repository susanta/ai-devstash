import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";

import { auth } from "@/auth";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { ItemGrid, ItemGridSkeleton } from "@/components/items/ItemGrid";
import { NewItemDialog } from "@/components/items/NewItemDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { SIGN_IN_PATH } from "@/lib/auth/routes";
import { getItemTypeLabel, getItemTypeNameFromSlug, isCreatableItemType } from "@/lib/constants/item-types";
import { getItemsByType, getItemTypeBySlug } from "@/lib/db/items";

const SKELETON_CARD_COUNT = 6;

async function ItemsContent({ slug }: { slug: string }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(SIGN_IN_PATH);

  const itemType = await getItemTypeBySlug(userId, slug);
  if (!itemType) notFound();

  const items = await getItemsByType(userId, itemType.id);
  const label = getItemTypeLabel(itemType.name);
  // File, image and custom types can't be created from the dialog yet, so they get no add button.
  const creatableType = isCreatableItemType(itemType.name) ? itemType.name : null;

  return (
    <>
      <header className="flex items-center gap-3">
        <TypeIcon typeName={itemType.name} size="md" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">{label}</h1>
          <p className="text-sm text-muted-foreground">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
        {creatableType && (
          <NewItemDialog defaultType={creatableType} triggerLabel={`Add ${creatableType}`} />
        )}
      </header>
      <ItemGrid items={items} emptyMessage={`No ${label.toLowerCase()} yet.`} />
    </>
  );
}

function ItemsContentSkeleton({ gallery }: { gallery: boolean }) {
  return (
    <>
      <header className="flex items-center gap-3">
        <Skeleton className="size-8" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-16" />
        </div>
      </header>
      <ItemGridSkeleton count={SKELETON_CARD_COUNT} gallery={gallery} />
    </>
  );
}

// Reads the slug inside Suspense (Cache Components) so the inner fallback can match the type's cards.
async function ItemsSection({ params }: { params: PageProps<"/items/[type]">["params"] }) {
  const { type: slug } = await params;
  const gallery = getItemTypeNameFromSlug(slug) === "image";

  return (
    <Suspense fallback={<ItemsContentSkeleton gallery={gallery} />}>
      <ItemsContent slug={slug} />
    </Suspense>
  );
}

export default function ItemsPage({ params }: PageProps<"/items/[type]">) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <Suspense fallback={<ItemsContentSkeleton gallery={false} />}>
        <ItemsSection params={params} />
      </Suspense>
    </div>
  );
}
