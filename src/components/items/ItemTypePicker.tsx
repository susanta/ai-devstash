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

/** Button-group radio picker for the item types that can be created from the New item dialog. */
export function ItemTypePicker({ labelId, value, onChange, disabled }: ItemTypePickerProps) {
  return (
    <div className="space-y-1.5">
      <Label id={labelId}>Type</Label>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2">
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
              className={cn("capitalize", selected && "ring-1 ring-ring")}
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
