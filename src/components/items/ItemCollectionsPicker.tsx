"use client";

import { Check, Folder } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useCollectionOptions, type CollectionOptionsState } from "@/hooks/use-collection-options";
import { cn } from "@/lib/utils";

interface ItemCollectionsPickerProps {
  id: string;
  /** Ids of the chosen collections. */
  value: string[];
  onChange: (collectionIds: string[]) => void;
  disabled: boolean;
  errors?: string[];
  /** When set, the chosen ids are posted with the form as repeated hidden inputs of this name. */
  name?: string;
}

/**
 * Multi-select of the user's collections for the item create and edit forms: each collection
 * is a toggle button. Loads the collections itself when it mounts.
 */
export function ItemCollectionsPicker({ id, value, onChange, disabled, errors, name }: ItemCollectionsPickerProps) {
  const { state, retry } = useCollectionOptions();
  const labelId = `${id}-label`;
  const hasErrors = Boolean(errors?.length);

  function toggle(collectionId: string) {
    onChange(value.includes(collectionId) ? value.filter((v) => v !== collectionId) : [...value, collectionId]);
  }

  return (
    <div className="space-y-1.5">
      <Label id={labelId}>Collections</Label>
      <div
        role="group"
        aria-labelledby={labelId}
        aria-describedby={hasErrors ? `${id}-error` : undefined}
        className="flex flex-wrap gap-2"
      >
        <PickerOptions state={state} value={value} disabled={disabled} onToggle={toggle} onRetry={retry} />
      </div>
      {name && value.map((collectionId) => <input key={collectionId} type="hidden" name={name} value={collectionId} />)}
      {hasErrors && (
        <p id={`${id}-error`} className="text-xs text-destructive">
          {errors?.[0]}
        </p>
      )}
    </div>
  );
}

interface PickerOptionsProps {
  state: CollectionOptionsState;
  value: string[];
  disabled: boolean;
  onToggle: (collectionId: string) => void;
  onRetry: () => void;
}

function PickerOptions({ state, value, disabled, onToggle, onRetry }: PickerOptionsProps) {
  if (state.status === "loading") {
    return (
      <>
        <Skeleton className="h-7 w-24" />
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-7 w-20" />
      </>
    );
  }

  if (state.status === "error") {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        {state.error}
        <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={onRetry}>
          Try again
        </Button>
      </p>
    );
  }

  if (state.options.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No collections yet. Create one with &quot;New collection&quot;.
      </p>
    );
  }

  return state.options.map((collection) => {
    const selected = value.includes(collection.id);
    const Icon = selected ? Check : Folder;
    return (
      <Button
        key={collection.id}
        type="button"
        aria-pressed={selected}
        variant={selected ? "secondary" : "outline"}
        size="sm"
        disabled={disabled}
        onClick={() => onToggle(collection.id)}
        className={cn("max-w-full", selected && "ring-1 ring-ring")}
      >
        <Icon className="text-muted-foreground" />
        <span className="truncate">{collection.name}</span>
      </Button>
    );
  });
}
