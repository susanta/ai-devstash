import { Pin, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { CardCopyButton } from "@/components/items/CardCopyButton";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ITEM_TYPE_BORDER_COLORS } from "@/lib/constants/item-types";
import { formatShortDate } from "@/lib/dashboard";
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
        <div className="flex items-start gap-3">
          <TypeIcon typeName={item.typeName} size="md" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-medium">{item.title}</h3>
            <p className="truncate text-xs text-muted-foreground">{item.description}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {item.copyText && <CardCopyButton value={item.copyText} title={item.title} />}
            {item.isPinned && <Pin className="size-4 text-muted-foreground" />}
            {item.isFavorite && <Star className="size-4 fill-note text-note" />}
          </div>
        </div>
        {item.preview && (
          <pre className="relative max-h-32 flex-1 overflow-hidden rounded-lg border bg-background p-3 font-mono text-xs leading-relaxed after:absolute after:inset-x-0 after:bottom-0 after:h-10 after:bg-linear-to-t after:from-background">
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

export function ItemCardSkeleton() {
  return (
    <Card className="border-l-4 px-4">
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
