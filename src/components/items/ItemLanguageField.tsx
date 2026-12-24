"use client";

import { ItemFormField } from "@/components/items/ItemFormField";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getCodeLanguageOptions, toLanguageSelectValue } from "@/lib/constants/code-languages";

interface ItemLanguageFieldProps {
  formId: string;
  /** The form's language; empty means plain text. */
  value: string;
  onChange: (language: string) => void;
  disabled: boolean;
  errors?: string[];
  /** Set to post the language with the form (the edit form's server action). */
  name?: string;
}

/** Language dropdown for code types, shown above the Content editor so a pick re-highlights it. */
export function ItemLanguageField({ formId, value, onChange, disabled, errors, name }: ItemLanguageFieldProps) {
  const id = `${formId}-language`;
  const options = getCodeLanguageOptions(value);

  return (
    <ItemFormField id={id} label="Language" errors={errors}>
      <Select
        value={toLanguageSelectValue(value)}
        items={options}
        disabled={disabled}
        onValueChange={(next) => onChange(next ?? "")}
      >
        <SelectTrigger
          id={id}
          className="w-full sm:w-56"
          aria-invalid={errors?.length ? true : undefined}
          aria-describedby={errors?.length ? `${id}-error` : undefined}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value ?? "plaintext"} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {name && <input type="hidden" name={name} value={value} />}
    </ItemFormField>
  );
}
