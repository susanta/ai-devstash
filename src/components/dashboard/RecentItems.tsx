import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ITEM_TYPE_RING_COLORS } from "@/lib/constants/item-types";
import { formatShortDate } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/lib/db/items";

interface RecentItemsProps {
  items: DashboardItem[];
}

function RecentItemCard({ item }: { item: DashboardItem }) {
  return (
    <li>
      <ItemDrawerTrigger itemId={item.id}>
        <Card
          className={cn(
            "flex-row items-center gap-3 px-4 py-3 transition-shadow",
            ITEM_TYPE_RING_COLORS[item.typeName]
          )}
        >
          <TypeIcon typeName={item.typeName} size="md" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{item.title}</p>
            <p className="truncate text-xs text-muted-foreground">{item.description}</p>
          </div>
          <div className="hidden md:block">
            <TagList tags={item.tags} />
          </div>
          <span className="w-14 shrink-0 text-right text-xs text-muted-foreground">
            {formatShortDate(item.updatedAt)}
          </span>
        </Card>
      </ItemDrawerTrigger>
    </li>
  );
}

export function RecentItems({ items }: RecentItemsProps) {
  return (
    <section>
      <SectionHeader title="Recent Items" icon={Clock} />
      {items.length === 0 ? (
        <p className="text-muted-foreground">No items yet.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3">
          {items.map((item) => (
            <RecentItemCard key={item.id} item={item} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function RecentItemsSkeleton({ count }: { count: number }) {
  return (
    <section>
      <SectionHeader title="Recent Items" icon={Clock} />
      <ul className="grid gap-3">
        {Array.from({ length: count }, (_, i) => (
          <li key={i}>
            <Card className="flex-row items-center gap-3 px-4 py-3">
              <Skeleton className="size-8" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-3 w-10" />
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
