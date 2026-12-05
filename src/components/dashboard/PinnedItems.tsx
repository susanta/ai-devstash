import { Pin, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionHeader } from "@/components/dashboard/SectionHeader";
import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { ITEM_TYPE_RING_COLORS } from "@/lib/constants/item-types";
import { formatShortDate, getItemTypeById } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import type { MockItem } from "@/lib/mock-data";

interface PinnedItemsProps {
  items: MockItem[];
}

function PinnedItemCard({ item }: { item: MockItem }) {
  const type = getItemTypeById(item.itemTypeId);
  const preview = item.content ?? item.url ?? item.fileName;

  return (
    <Card
      className={cn("px-4 transition-shadow", type && ITEM_TYPE_RING_COLORS[type.name])}
    >
      <div className="flex items-start gap-3">
        {type && <TypeIcon typeName={type.name} size="md" />}
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">{item.title}</h3>
          <p className="truncate text-xs text-muted-foreground">
            {item.description}
          </p>
        </div>
        {item.isFavorite && <Star className="size-4 shrink-0 fill-note text-note" />}
      </div>
      {preview && (
        <pre className="relative max-h-32 overflow-hidden rounded-lg border bg-background p-3 font-mono text-xs leading-relaxed after:absolute after:inset-x-0 after:bottom-0 after:h-10 after:bg-linear-to-t after:from-background">
          <code>{preview}</code>
        </pre>
      )}
      <div className="flex items-center justify-between gap-2">
        <TagList tags={item.tags} />
        <span className="shrink-0 text-xs text-muted-foreground">
          {formatShortDate(item.updatedAt)}
        </span>
      </div>
    </Card>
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
