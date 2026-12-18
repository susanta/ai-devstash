import { Pin, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { CardCopyButton } from "@/components/items/CardCopyButton";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ITEM_TYPE_RING_COLORS } from "@/lib/constants/item-types";
import { formatShortDate } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import type { DashboardItem } from "@/lib/db/items";

interface PinnedItemsProps {
  items: DashboardItem[];
}

function PinnedItemCard({ item }: { item: DashboardItem }) {
  return (
    <ItemDrawerTrigger itemId={item.id} className="h-full">
      <Card className={cn("h-full px-4 transition-shadow", ITEM_TYPE_RING_COLORS[item.typeName])}>
        <div className="flex items-start gap-3">
          <TypeIcon typeName={item.typeName} size="md" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-medium">{item.title}</h3>
            <p className="truncate text-xs text-muted-foreground">
              {item.description}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {item.copyText && <CardCopyButton value={item.copyText} title={item.title} />}
            {item.isFavorite && <Star className="size-4 fill-note text-note" />}
          </div>
        </div>
        {item.preview && (
          <pre className="relative max-h-32 overflow-hidden rounded-lg border bg-background p-3 font-mono text-xs leading-relaxed after:absolute after:inset-x-0 after:bottom-0 after:h-10 after:bg-linear-to-t after:from-background">
            <code>{item.preview}</code>
          </pre>
        )}
        <div className="flex items-center justify-between gap-2">
          <TagList tags={item.tags} />
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatShortDate(item.updatedAt)}
          </span>
        </div>
      </Card>
    </ItemDrawerTrigger>
  );
}

export function PinnedItems({ items }: PinnedItemsProps) {
  if (items.length === 0) return null;

  return (
    <section>
      <SectionHeader title="Pinned" icon={Pin} />
      <div className="grid gap-4 lg:grid-cols-2">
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
      <div className="grid gap-4 lg:grid-cols-2">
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
