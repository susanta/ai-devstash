import { Pin, Star } from "lucide-react";

import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { CardCopyButton } from "@/components/items/CardCopyButton";
import { formatShortDate } from "@/lib/dashboard";
import type { DashboardItem } from "@/lib/db/items";
import { cn } from "@/lib/utils";

interface ItemCardHeaderProps {
  item: DashboardItem;
  /** Show the pin mark (left out where every card is pinned, e.g. the dashboard's Pinned section). */
  showPin?: boolean;
}

/** Type icon, title, description, quick copy and the pin/favorite marks of an item card. */
export function ItemCardHeader({ item, showPin = true }: ItemCardHeaderProps) {
  return (
    <div className="flex items-start gap-3">
      <TypeIcon typeName={item.typeName} size="md" />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-medium">{item.title}</h3>
        <p className="truncate text-xs text-muted-foreground">{item.description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {item.canCopy && <CardCopyButton itemId={item.id} title={item.title} />}
        {showPin && item.isPinned && <Pin className="size-4 text-muted-foreground" />}
        {item.isFavorite && <Star className="size-4 fill-note text-note" />}
      </div>
    </div>
  );
}

/**
 * Monospace preview of the item's content, URL or file name, faded out at the bottom.
 * Lines wrap on small screens so they aren't cut off; from md they stay unwrapped like code.
 */
export function ItemPreview({ preview, className }: { preview: string | null; className?: string }) {
  if (!preview) return null;

  return (
    <pre
      className={cn(
        "relative max-h-32 overflow-hidden rounded-lg border bg-background p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-break-word md:whitespace-pre md:wrap-normal after:absolute after:inset-x-0 after:bottom-0 after:h-10 after:bg-linear-to-t after:from-background",
        className,
      )}
    >
      <code>{preview}</code>
    </pre>
  );
}

/** Tags and last-updated date along the bottom of an item card. */
export function ItemCardFooter({ item }: { item: DashboardItem }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <TagList tags={item.tags} />
      <span className="shrink-0 text-xs text-muted-foreground">{formatShortDate(item.updatedAt)}</span>
    </div>
  );
}
