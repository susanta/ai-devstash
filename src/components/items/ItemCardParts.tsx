import { Pin, Star } from "lucide-react";

import { TagList } from "@/components/dashboard/TagList";
import { TypeIcon } from "@/components/dashboard/TypeIcon";
import { CardCopyButton } from "@/components/items/CardCopyButton";
import { formatShortDate } from "@/lib/dashboard";
import type { DashboardItem } from "@/lib/db/items";
import { cn } from "@/lib/utils";

interface ItemStatusMarksProps {
  item: Pick<DashboardItem, "isPinned" | "isFavorite">;
  /** `sm` for list rows, `md` for cards. */
  size?: "sm" | "md";
}

/** Pin and favorite icons for an item that is pinned or favorited (display only). */
export function ItemStatusMarks({ item, size = "md" }: ItemStatusMarksProps) {
  const iconSize = size === "sm" ? "size-3.5 shrink-0" : "size-4";
  return (
    <>
      {item.isPinned && <Pin className={cn(iconSize, "text-muted-foreground")} />}
      {item.isFavorite && <Star className={cn(iconSize, "fill-note text-note")} />}
    </>
  );
}

interface ItemCardHeaderProps {
  item: DashboardItem;
}

/** Type icon, title, description, quick copy and the pin/favorite marks of an item card. */
export function ItemCardHeader({ item }: ItemCardHeaderProps) {
  return (
    <div className="flex items-start gap-3">
      <TypeIcon typeName={item.typeName} size="md" />
      <div className="min-w-0 flex-1">
        <h3 className="truncate font-medium">{item.title}</h3>
        <p className="truncate text-xs text-muted-foreground">{item.description}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {item.canCopy && <CardCopyButton itemId={item.id} title={item.title} />}
        <ItemStatusMarks item={item} />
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
export function ItemCardFooter({ item, className }: { item: DashboardItem; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <TagList tags={item.tags} />
      <span className="shrink-0 text-xs text-muted-foreground">{formatShortDate(item.updatedAt)}</span>
    </div>
  );
}
