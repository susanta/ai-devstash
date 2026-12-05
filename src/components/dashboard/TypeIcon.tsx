import { cn } from "@/lib/utils";
import {
  ITEM_TYPE_BG_COLORS,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
} from "@/lib/constants/item-types";

interface TypeIconProps {
  typeName: string;
  size?: "sm" | "md";
}

export function TypeIcon({ typeName, size = "sm" }: TypeIconProps) {
  const Icon = ITEM_TYPE_ICONS[typeName];
  if (!Icon) return null;

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-md",
        size === "sm" ? "size-6" : "size-8",
        ITEM_TYPE_BG_COLORS[typeName],
        ITEM_TYPE_TEXT_COLORS[typeName]
      )}
    >
      <Icon className={size === "sm" ? "size-3.5" : "size-4"} />
    </span>
  );
}
