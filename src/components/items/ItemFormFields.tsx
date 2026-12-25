"use client";

import { AiDescriptionButton } from "@/components/items/AiDescriptionButton";
import { AiTagSuggestions } from "@/components/items/AiTagSuggestions";
import { ItemCollectionsPicker } from "@/components/items/ItemCollectionsPicker";
import { ItemContentField } from "@/components/items/ItemContentField";
import { ItemFormField as Field } from "@/components/items/ItemFormField";
import { ItemLanguageField } from "@/components/items/ItemLanguageField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ItemFormControls } from "@/hooks/use-item-form-values";
import { getItemTypeFields } from "@/lib/constants/item-types";
import { canGenerateDescription, canSuggestTags, toAutoTagInput, toDescriptionInput } from "@/lib/validations/ai";
import { addTagToInput } from "@/lib/validations/items";
import type { ItemFormFieldErrors } from "@/types/item";

interface ItemFormFieldsProps extends ItemFormControls {
  formId: string;
  typeName: string;
  fieldErrors: ItemFormFieldErrors & { collectionIds?: string[] };
  /** Inputs read-only and buttons disabled while the form is saving. */
  disabled: boolean;
  /** The uploaded or stored file name, which the AI description can use. */
  fileName?: string | null;
  collectionIds: string[];
  onCollectionsChange: (ids: string[]) => void;
  /** Gives the editor, language and collections inputs form names (the edit form posts FormData). */
  postWithForm?: boolean;
  /** The create form requires a URL for links; editing validates on the server. */
  urlRequired?: boolean;
}

/**
 * Fields shared by the New item dialog and the drawer edit form: title, description (with AI
 * Generate), URL, language, content, tags (with AI suggestions) and collections. Only the fields
 * the item's type has are shown; no type has both a URL and content.
 */
export function ItemFormFields({
  formId,
  typeName,
  values,
  setValue,
  inputProps,
  fieldErrors,
  disabled,
  fileName,
  collectionIds,
  onCollectionsChange,
  postWithForm = false,
  urlRequired = false,
}: ItemFormFieldsProps) {
  const fields = getItemTypeFields(typeName);

  return (
    <>
      <Field id={`${formId}-title`} label="Title" errors={fieldErrors.title}>
        <Input {...inputProps("title")} required autoFocus />
      </Field>

      <Field
        id={`${formId}-description`}
        label="Description"
        errors={fieldErrors.description}
        action={
          <AiDescriptionButton
            key={typeName}
            getInput={() => toDescriptionInput(typeName, values, fileName)}
            canGenerate={canGenerateDescription(typeName, values, fileName)}
            hasDescription={Boolean(values.description.trim())}
            onGenerated={(description) => setValue("description", description)}
            disabled={disabled}
          />
        }
      >
        <Textarea {...inputProps("description")} rows={2} />
      </Field>

      {fields.url && (
        <Field id={`${formId}-url`} label="URL" errors={fieldErrors.url}>
          <Input {...inputProps("url")} type="url" placeholder="https://" required={urlRequired} />
        </Field>
      )}

      {fields.language && (
        <ItemLanguageField
          formId={formId}
          name={postWithForm ? "language" : undefined}
          value={values.language}
          onChange={(language) => setValue("language", language)}
          disabled={disabled}
          errors={fieldErrors.language}
        />
      )}

      <ItemContentField
        formId={formId}
        typeName={typeName}
        name={postWithForm ? "content" : undefined}
        value={values.content}
        language={values.language}
        onChange={(content) => setValue("content", content)}
        readOnly={disabled}
        errors={fieldErrors.content}
      />

      <Field id={`${formId}-tags`} label="Tags" errors={fieldErrors.tags} hint="Separate tags with commas.">
        <Input {...inputProps("tags")} placeholder="react, hooks" />
      </Field>

      <AiTagSuggestions
        key={typeName}
        getInput={() => toAutoTagInput(typeName, values)}
        canSuggest={canSuggestTags(typeName, values)}
        onAccept={(tag) => setValue("tags", addTagToInput(values.tags, tag))}
        disabled={disabled}
      />

      <ItemCollectionsPicker
        id={`${formId}-collections`}
        name={postWithForm ? "collectionIds" : undefined}
        value={collectionIds}
        onChange={onCollectionsChange}
        disabled={disabled}
        errors={fieldErrors.collectionIds}
      />
    </>
  );
}
