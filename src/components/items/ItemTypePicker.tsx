"use client";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  CREATABLE_ITEM_TYPES,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
  type CreatableItemType,
} from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";

interface ItemTypePickerProps {
  labelId: string;
  value: CreatableItemType;
  onChange: (typeName: CreatableItemType) => void;
  disabled: boolean;
}

/** Radio picker (4 columns on phones, one row of 7 from `sm`) for the item types that can be created from the New item dialog. */
export function ItemTypePicker({ labelId, value, onChange, disabled }: ItemTypePickerProps) {
  return (
    <div className="space-y-1.5">
      <Label id={labelId}>Type</Label>
      <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {CREATABLE_ITEM_TYPES.map((typeName) => {
          const Icon = ITEM_TYPE_ICONS[typeName];
          const selected = typeName === value;
          return (
            <Button
              key={typeName}
              type="button"
              role="radio"
              aria-checked={selected}
              variant={selected ? "secondary" : "outline"}
              size="sm"
              disabled={disabled}
              onClick={() => onChange(typeName)}
              className={cn("h-auto flex-col gap-1 py-2 text-xs capitalize", selected && "ring-1 ring-ring")}
            >
              <Icon className={ITEM_TYPE_TEXT_COLORS[typeName]} />
              {typeName}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
