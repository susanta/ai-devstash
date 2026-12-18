"use client";

import { CodeEditor } from "@/components/items/CodeEditor";
import { ItemFormField } from "@/components/items/ItemFormField";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { getItemTypeFields } from "@/lib/constants/item-types";

interface ItemContentFieldProps {
  formId: string;
  typeName: string;
  value: string;
  /** The item's language, for the code editor's highlighting and label. */
  language: string;
  onChange: (content: string) => void;
  readOnly: boolean;
  errors?: string[];
  /** Set to post the content with the form (the edit form's server action). */
  name?: string;
}

/**
 * The Content field of the item create and edit forms: the Monaco editor for code types
 * (those with a language field: snippet, command), the markdown editor for prompts and
 * notes, and nothing for types without content.
 */
export function ItemContentField({
  formId,
  typeName,
  value,
  language,
  onChange,
  readOnly,
  errors,
  name,
}: ItemContentFieldProps) {
  const fields = getItemTypeFields(typeName);
  if (!fields.content) return null;

  const id = `${formId}-content`;
  const invalid = Boolean(errors?.length);

  return (
    <ItemFormField id={id} label="Content" errors={errors}>
      {fields.language ? (
        <CodeEditor
          name={name}
          value={value}
          language={language}
          onChange={onChange}
          readOnly={readOnly}
          ariaLabel="Content"
          invalid={invalid}
        />
      ) : (
        <MarkdownEditor
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          readOnly={readOnly}
          ariaLabel="Content"
          ariaDescribedBy={invalid ? `${id}-error` : undefined}
          invalid={invalid}
        />
      )}
    </ItemFormField>
  );
}
