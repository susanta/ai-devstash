import { ITEM_TYPE_BG_COLORS, ITEM_TYPE_ICONS, ITEM_TYPE_TEXT_COLORS } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";

/** Type-colored pill with the type's icon and name, shown in the item drawer header. */
export function ItemTypeBadge({ typeName }: { typeName: string }) {
  const Icon = ITEM_TYPE_ICONS[typeName];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium capitalize",
        ITEM_TYPE_BG_COLORS[typeName] ?? "bg-muted",
        ITEM_TYPE_TEXT_COLORS[typeName]
      )}
    >
      {Icon && <Icon className="size-3.5" />}
      {typeName}
    </span>
  );
}
