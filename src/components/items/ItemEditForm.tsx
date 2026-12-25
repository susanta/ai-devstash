"use client";

import { useRouter } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { toast } from "sonner";

import { updateItemFromForm, type UpdateItemFieldErrors, type UpdateItemResult } from "@/actions/items";
import { ItemDetailsList } from "@/components/items/ItemDetailsList";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemTypeBadge } from "@/components/items/ItemTypeBadge";
import { Button } from "@/components/ui/button";
import { SheetTitle } from "@/components/ui/sheet";
import { useItemFormValues } from "@/hooks/use-item-form-values";
import { getItemTypeFields } from "@/lib/constants/item-types";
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
  const form = useItemFormValues(() => toFormValues(item), {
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
          <Button type="submit" form={formId} size="sm" disabled={isSaving || !form.values.title.trim()}>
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

        <ItemFormFields
          formId={formId}
          typeName={item.typeName}
          {...form}
          fieldErrors={fieldErrors}
          disabled={isSaving}
          fileName={item.fileName}
          collectionIds={collectionIds}
          onCollectionsChange={setCollectionIds}
          postWithForm
        />

        <ItemDetailsList item={item} showLanguage={!fields.language} />
      </form>
    </>
  );
}
