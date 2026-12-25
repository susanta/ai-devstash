"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface SelectOption<T> {
  value: T;
  label: string;
}

interface OptionSelectProps<T> {
  id: string;
  value: T;
  options: readonly SelectOption<T>[];
  /** Called only with a different value (a `null` only when one of the options has it). */
  onChange: (value: T) => void;
  disabled?: boolean;
  triggerClassName?: string;
  ariaLabel?: string;
  ariaInvalid?: boolean;
  ariaDescribedBy?: string;
}

/** shadcn Select over a fixed list of options with labels (settings, sort order, language). */
export function OptionSelect<T extends string | number | null>({
  id,
  value,
  options,
  onChange,
  disabled,
  triggerClassName,
  ariaLabel,
  ariaInvalid,
  ariaDescribedBy,
}: OptionSelectProps<T>) {
  const allowsNull = options.some((option) => option.value === null);

  return (
    <Select
      value={value}
      items={options}
      disabled={disabled}
      onValueChange={(next) => {
        if (next === value || (next === null && !allowsNull)) return;
        onChange(next as T);
      }}
    >
      <SelectTrigger
        id={id}
        className={triggerClassName}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid || undefined}
        aria-describedby={ariaDescribedBy}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={String(option.value)} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
