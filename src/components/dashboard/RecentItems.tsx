import { Clock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { formatShortDate } from "@/lib/dashboard";
import type { DashboardItem } from "@/lib/db/items";

interface RecentItemsProps {
  items: DashboardItem[];
}

function RecentItemRow({ item }: { item: DashboardItem }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50">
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
        <Card className="py-0">
          <ul className="divide-y">
            {items.map((item) => (
              <RecentItemRow key={item.id} item={item} />
            ))}
          </ul>
        </Card>
      )}
    </section>
  );
}

export function RecentItemsSkeleton({ count }: { count: number }) {
  return (
    <section>
      <SectionHeader title="Recent Items" icon={Clock} />
      <Card className="py-0">
        <ul className="divide-y">
          {Array.from({ length: count }, (_, i) => (
            <li key={i} className="flex items-center gap-3 px-4 py-3">
              <Skeleton className="size-8" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-3 w-10" />
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
