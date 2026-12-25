"use client";

import { useState } from "react";

import type { ItemFormFieldErrors, ItemFormValues } from "@/types/item";

export const EMPTY_ITEM_FORM_VALUES: ItemFormValues = {
  title: "",
  description: "",
  content: "",
  language: "",
  url: "",
  tags: "",
};

interface UseItemFormValuesOptions {
  /** Prefix for input ids (`<formId>-<name>`), matching `ItemFormField` ids. */
  formId: string;
  fieldErrors: ItemFormFieldErrors;
  /** Inputs are read-only while the form is saving. */
  readOnly: boolean;
}

/**
 * Controlled values for the item create and edit forms, plus `inputProps(name)` that wires
 * an input's id, name, value, change handler, read-only state and error description.
 */
export function useItemFormValues(
  initial: ItemFormValues | (() => ItemFormValues),
  { formId, fieldErrors, readOnly }: UseItemFormValuesOptions,
) {
  const [values, setValues] = useState(initial);

  function setValue(name: keyof ItemFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function inputProps(name: keyof ItemFormValues) {
    const id = `${formId}-${name}`;
    const hasError = Boolean(fieldErrors[name]?.length);
    return {
      id,
      name,
      value: values[name],
      onChange: (event: { target: { value: string } }) => setValue(name, event.target.value),
      readOnly,
      "aria-invalid": hasError || undefined,
      "aria-describedby": hasError ? `${id}-error` : undefined,
    };
  }

  return { values, setValue, inputProps };
}

/** What `useItemFormValues` returns, for components that render the shared item fields. */
export type ItemFormControls = ReturnType<typeof useItemFormValues>;
