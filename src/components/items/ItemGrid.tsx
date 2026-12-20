import { ImageCard, ImageCardSkeleton } from "@/components/items/ImageCard";
import { ItemCard, ItemCardSkeleton } from "@/components/items/ItemCard";
import type { DashboardItem } from "@/lib/db/items";

// 1 column on mobile, 2 from md, 3 from xl (at lg the sidebar leaves cards too narrow).
// Explicit grid-cols-1 (minmax(0, 1fr)) so a long code preview line can't widen the column.
const GRID_CLASSES = "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3";

interface ItemGridProps {
  items: DashboardItem[];
  emptyMessage: string;
}

export function ItemGrid({ items, emptyMessage }: ItemGridProps) {
  if (items.length === 0) {
    return <p className="text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <div className={GRID_CLASSES}>
      {items.map((item) =>
        item.typeName === "image" ? (
          <ImageCard key={item.id} item={item} />
        ) : (
          <ItemCard key={item.id} item={item} />
        )
      )}
    </div>
  );
}

interface ItemGridSkeletonProps {
  count: number;
  /** Image thumbnails instead of regular item cards. */
  gallery?: boolean;
}

export function ItemGridSkeleton({ count, gallery = false }: ItemGridSkeletonProps) {
  const CardSkeleton = gallery ? ImageCardSkeleton : ItemCardSkeleton;
  return (
    <div className={GRID_CLASSES}>
      {Array.from({ length: count }, (_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
