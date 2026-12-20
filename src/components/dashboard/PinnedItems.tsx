import { Pin } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { ItemCardFooter, ItemCardHeader, ItemPreview } from "@/components/items/ItemCardParts";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ITEM_TYPE_RING_COLORS } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/lib/db/items";

interface PinnedItemsProps {
  items: DashboardItem[];
}

function PinnedItemCard({ item }: { item: DashboardItem }) {
  return (
    <ItemDrawerTrigger itemId={item.id} className="h-full">
      <Card className={cn("h-full px-4 transition-shadow", ITEM_TYPE_RING_COLORS[item.typeName])}>
        <ItemCardHeader item={item} showPin={false} />
        <ItemPreview preview={item.preview} />
        <ItemCardFooter item={item} />
      </Card>
    </ItemDrawerTrigger>
  );
}

export function PinnedItems({ items }: PinnedItemsProps) {
  if (items.length === 0) return null;

  return (
    <section>
      <SectionHeader title="Pinned" icon={Pin} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {items.map((item) => (
          <PinnedItemCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}

export function PinnedItemsSkeleton() {
  return (
    <section>
      <SectionHeader title="Pinned" icon={Pin} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <Card key={i} className="px-4">
            <div className="flex items-start gap-3">
              <Skeleton className="size-8" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-3/4" />
              </div>
            </div>
            <Skeleton className="h-24 w-full" />
          </Card>
        ))}
      </div>
    </section>
  );
}
