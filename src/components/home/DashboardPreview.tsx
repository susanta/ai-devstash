import {
  ITEM_TYPE_DOT_COLORS,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
  getItemTypeLabel,
} from "@/lib/constants/item-types";
import { PREVIEW_CARDS, PREVIEW_SIDEBAR_TYPES } from "@/lib/constants/homepage";
import { cn } from "@/lib/utils";

/** Simplified, decorative dashboard: type sidebar and a grid of color-topped item cards. */
export function DashboardPreview() {
  return (
    <div className="flex h-64 gap-3 p-3 sm:h-72" aria-hidden>
      <ul className="hidden w-28 shrink-0 space-y-1 border-r pr-3 sm:block">
        {PREVIEW_SIDEBAR_TYPES.map((type, i) => {
          const Icon = ITEM_TYPE_ICONS[type];
          return (
            <li
              key={type}
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground",
                i === 0 && "bg-muted text-foreground",
              )}
            >
              <Icon className={cn("size-3.5", ITEM_TYPE_TEXT_COLORS[type])} />
              {getItemTypeLabel(type)}
            </li>
          );
        })}
      </ul>
      <div className="grid flex-1 grid-cols-2 content-start gap-2.5 lg:grid-cols-3">
        {PREVIEW_CARDS.map(({ title, type }) => (
          <div
            key={title}
            className="overflow-hidden rounded-lg border bg-background/60"
          >
            <div className={cn("h-1", ITEM_TYPE_DOT_COLORS[type])} />
            <div className="space-y-1.5 p-2.5">
              <p className="truncate text-xs font-semibold">{title}</p>
              <div className="h-1.5 rounded-full bg-muted" />
              <div className="h-1.5 w-2/3 rounded-full bg-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
