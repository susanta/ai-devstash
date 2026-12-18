import { Pin, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TagList } from "@/components/dashboard/TagList";
import { ImageThumbnail } from "@/components/items/ImageThumbnail";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { formatShortDate } from "@/lib/dashboard";
import type { DashboardItem } from "@/lib/db/items";

interface ImageCardProps {
  item: DashboardItem;
}

/** Gallery card for image items: a 16:9 thumbnail above the title, tags and date. */
export function ImageCard({ item }: ImageCardProps) {
  return (
    <ItemDrawerTrigger itemId={item.id} className="h-full">
      <Card className="h-full gap-3 pt-0 transition-shadow hover:shadow-md">
        <ImageThumbnail itemId={item.id} alt={item.title} />
        <div className="flex items-start gap-2 px-4">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-medium">{item.title}</h3>
            {item.description && (
              <p className="truncate text-xs text-muted-foreground">{item.description}</p>
            )}
          </div>
          <div className="flex shrink-0 gap-1.5">
            {item.isPinned && <Pin className="size-4 text-muted-foreground" />}
            {item.isFavorite && <Star className="size-4 fill-note text-note" />}
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 px-4">
          <TagList tags={item.tags} />
          <span className="shrink-0 text-xs text-muted-foreground">
            {formatShortDate(item.updatedAt)}
          </span>
        </div>
      </Card>
    </ItemDrawerTrigger>
  );
}

export function ImageCardSkeleton() {
  return (
    <Card className="gap-3 pt-0">
      <Skeleton className="aspect-video w-full rounded-none" />
      <div className="space-y-2 px-4">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-3/4" />
      </div>
    </Card>
  );
}
