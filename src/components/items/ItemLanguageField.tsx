"use client";

import { ItemFormField } from "@/components/items/ItemFormField";
import { OptionSelect } from "@/components/shared/OptionSelect";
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
      <OptionSelect
        id={id}
        value={toLanguageSelectValue(value)}
        options={options}
        onChange={(next) => onChange(next ?? "")}
        disabled={disabled}
        triggerClassName="w-full sm:w-56"
        ariaInvalid={Boolean(errors?.length)}
        ariaDescribedBy={errors?.length ? `${id}-error` : undefined}
      />
      {name && <input type="hidden" name={name} value={value} />}
    </ItemFormField>
  );
}
