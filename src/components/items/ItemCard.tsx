import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ItemCardFooter, ItemCardHeader, ItemPreview } from "@/components/items/ItemCardParts";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ITEM_TYPE_BORDER_COLORS } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/lib/db/items";

interface ItemCardProps {
  item: DashboardItem;
}

export function ItemCard({ item }: ItemCardProps) {
  return (
    <ItemDrawerTrigger itemId={item.id} className="h-full">
      <Card
        className={cn(
          "h-full border-l-4 px-4 transition-shadow hover:shadow-md",
          ITEM_TYPE_BORDER_COLORS[item.typeName]
        )}
      >
        <ItemCardHeader item={item} />
        <ItemPreview preview={item.preview} className="flex-1" />
        <ItemCardFooter item={item} />
      </Card>
    </ItemDrawerTrigger>
  );
}

/** Card-shaped placeholder; `className` adjusts the frame (the dashboard's Pinned cards have no left border). */
export function ItemCardSkeleton({ className = "border-l-4" }: { className?: string }) {
  return (
    <Card className={cn("px-4", className)}>
      <div className="flex items-start gap-3">
        <Skeleton className="size-8" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-3/4" />
        </div>
      </div>
      <Skeleton className="h-24 w-full" />
    </Card>
  );
}
