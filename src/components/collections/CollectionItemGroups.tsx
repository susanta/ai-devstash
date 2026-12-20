import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { FileItemList } from "@/components/items/FileItemList";
import { ItemGrid, ItemGridSkeleton } from "@/components/items/ItemGrid";
import { Skeleton } from "@/components/ui/skeleton";
import { getItemTypeLabel } from "@/lib/constants/item-types";
import type { DashboardItem } from "@/lib/db/items";
import { groupItemsByType } from "@/lib/item-groups";

type HeadingLevel = "h2" | "h3";

interface TypeSectionProps {
  typeName: string;
  items: DashboardItem[];
  headingLevel: HeadingLevel;
}

function TypeSection({ typeName, items, headingLevel: Heading }: TypeSectionProps) {
  const label = getItemTypeLabel(typeName);

  return (
    <section className="space-y-4">
      <Heading className="flex items-center gap-2 font-semibold">
        <TypeIcon typeName={typeName} />
        {label}
        <span className="font-mono text-xs font-normal text-muted-foreground">{items.length}</span>
      </Heading>
      {/* Same view as the type's own /items page: a list for files, cards for everything else. */}
      {typeName === "file" ? (
        <FileItemList items={items} />
      ) : (
        <ItemGrid items={items} emptyMessage={`No ${label.toLowerCase()} yet.`} />
      )}
    </section>
  );
}

interface CollectionItemGroupsProps {
  items: DashboardItem[];
  emptyMessage?: string;
  /** `h3` when the groups sit under their own `h2` section heading (e.g. /favorites). */
  headingLevel?: HeadingLevel;
}

/** Items split into one section per type, each under a type heading (collection page, favorites). */
export function CollectionItemGroups({
  items,
  emptyMessage = "No items in this collection yet.",
  headingLevel = "h2",
}: CollectionItemGroupsProps) {
  if (items.length === 0) {
    return <p className="text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className="flex flex-col gap-10">
      {groupItemsByType(items).map((group) => (
        <TypeSection
          key={group.typeName}
          typeName={group.typeName}
          items={group.items}
          headingLevel={headingLevel}
        />
      ))}
    </div>
  );
}

const SKELETON_SECTION_COUNT = 2;
const SKELETON_CARDS_PER_SECTION = 3;

export function CollectionItemGroupsSkeleton() {
  return (
    <div className="flex flex-col gap-10">
      {Array.from({ length: SKELETON_SECTION_COUNT }, (_, i) => (
        <div key={i} className="space-y-4">
          <div className="flex items-center gap-2">
            <Skeleton className="size-6" />
            <Skeleton className="h-5 w-24" />
          </div>
          <ItemGridSkeleton count={SKELETON_CARDS_PER_SECTION} />
        </div>
      ))}
    </div>
  );
}
