"use client";

import { useRouter } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { toast } from "sonner";

import { updateItemFromForm, type UpdateItemFieldErrors, type UpdateItemResult } from "@/actions/items";
import { AiDescriptionButton } from "@/components/items/AiDescriptionButton";
import { AiTagSuggestions } from "@/components/items/AiTagSuggestions";
import { ItemCollectionsPicker } from "@/components/items/ItemCollectionsPicker";
import { ItemContentField } from "@/components/items/ItemContentField";
import { ItemDetailsList } from "@/components/items/ItemDrawerBody";
import { ItemFormField as Field } from "@/components/items/ItemFormField";
import { ItemLanguageField } from "@/components/items/ItemLanguageField";
import { ItemTypeBadge } from "@/components/items/ItemTypeBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { useItemFormValues } from "@/hooks/use-item-form-values";
import { getItemTypeFields } from "@/lib/constants/item-types";
import { canGenerateDescription, canSuggestTags, toAutoTagInput, toDescriptionInput } from "@/lib/validations/ai";
import { addTagToInput } from "@/lib/validations/items";
import type { ItemDetail, ItemFormValues } from "@/types/item";

/** Result of the last save, or null before the first one. */
type FormState = UpdateItemResult | null;

interface ItemEditFormProps {
  item: ItemDetail;
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
}

function toFormValues(item: ItemDetail): ItemFormValues {
  return {
    title: item.title,
    description: item.description ?? "",
    content: item.content ?? "",
    language: item.language ?? "",
    url: item.url ?? "",
    tags: item.tags.join(", "),
  };
}

/** Inline edit mode of the item drawer: its own header (Save/Cancel) and form fields. */
export function ItemEditForm({ item, onCancel, onSaved }: ItemEditFormProps) {
  const router = useRouter();
  const formId = useId();
  const fields = getItemTypeFields(item.typeName);

  // The form posts FormData to the `updateItemFromForm` server action; the wrapper
  // only reacts to its result (toast, back to view mode, refresh the card lists).
  const [state, formAction, isSaving] = useActionState<FormState, FormData>(
    async (_previous, formData) => {
      const result = await updateItemFromForm(item.id, formData);
      if (!result.success) {
        toast.error(result.error);
        return result;
      }
      toast.success("Item saved");
      onSaved(result.data);
      router.refresh();
      return result;
    },
    null,
  );
  const fieldErrors: UpdateItemFieldErrors = (state && !state.success && state.fieldErrors) || {};
  const { values, setValue, inputProps } = useItemFormValues(() => toFormValues(item), {
    formId,
    fieldErrors,
    readOnly: isSaving,
  });
  const [collectionIds, setCollectionIds] = useState(() => item.collections.map((collection) => collection.id));

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b px-6 py-3">
        <ItemTypeBadge typeName={item.typeName} />
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" form={formId} size="sm" disabled={isSaving || !values.title.trim()}>
            {isSaving ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
      <form
        id={formId}
        action={formAction}
        noValidate
        className="flex flex-1 flex-col gap-5 overflow-y-auto p-6"
      >
        <SheetTitle className="sr-only">Edit {item.title}</SheetTitle>

        <Field id={`${formId}-title`} label="Title" errors={fieldErrors.title}>
          <Input {...inputProps("title")} required autoFocus />
        </Field>

        <Field
          id={`${formId}-description`}
          label="Description"
          errors={fieldErrors.description}
          action={
            <AiDescriptionButton
              getInput={() => toDescriptionInput(item.typeName, values, item.fileName)}
              canGenerate={canGenerateDescription(item.typeName, values, item.fileName)}
              hasDescription={Boolean(values.description.trim())}
              onGenerated={(description) => setValue("description", description)}
              disabled={isSaving}
            />
          }
        >
          <Textarea {...inputProps("description")} rows={2} />
        </Field>

        {fields.language && (
          <ItemLanguageField
            formId={formId}
            name="language"
            value={values.language}
            onChange={(language) => setValue("language", language)}
            disabled={isSaving}
            errors={fieldErrors.language}
          />
        )}

        <ItemContentField
          formId={formId}
          typeName={item.typeName}
          name="content"
          value={values.content}
          language={values.language}
          onChange={(content) => setValue("content", content)}
          readOnly={isSaving}
          errors={fieldErrors.content}
        />

        {fields.url && (
          <Field id={`${formId}-url`} label="URL" errors={fieldErrors.url}>
            <Input {...inputProps("url")} type="url" placeholder="https://" />
          </Field>
        )}

        <Field
          id={`${formId}-tags`}
          label="Tags"
          errors={fieldErrors.tags}
          hint="Separate tags with commas."
        >
          <Input {...inputProps("tags")} placeholder="react, hooks" />
        </Field>

        <AiTagSuggestions
          getInput={() => toAutoTagInput(item.typeName, values)}
          canSuggest={canSuggestTags(item.typeName, values)}
          onAccept={(tag) => setValue("tags", addTagToInput(values.tags, tag))}
          disabled={isSaving}
        />

        <ItemCollectionsPicker
          id={`${formId}-collections`}
          name="collectionIds"
          value={collectionIds}
          onChange={setCollectionIds}
          disabled={isSaving}
          errors={fieldErrors.collectionIds}
        />

        <ItemDetailsList item={item} showLanguage={!fields.language} />
      </form>
    </>
  );
}
