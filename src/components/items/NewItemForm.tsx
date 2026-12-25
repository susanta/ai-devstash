"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type SubmitEvent, type TransitionStartFunction } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { createItem, type CreateItemFieldErrors } from "@/actions/items";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormField as Field } from "@/components/items/ItemFormField";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useDraftUpload } from "@/hooks/use-draft-upload";
import { EMPTY_ITEM_FORM_VALUES, useItemFormValues } from "@/hooks/use-item-form-values";
import { getItemTypeFields, type CreatableItemType } from "@/lib/constants/item-types";
import { isUploadKind } from "@/lib/uploads";
import { createItemSchema, parseTagsInput, type CreateItemInput } from "@/lib/validations/items";
import type { ItemFormValues, UploadedFile } from "@/types/item";

/** Builds the action input; fields the chosen type doesn't have are sent as null. */
function toCreateItemInput(
  typeName: CreatableItemType,
  values: ItemFormValues,
  file: UploadedFile | null,
  collectionIds: string[],
): CreateItemInput {
  const fields = getItemTypeFields(typeName);
  return {
    typeName,
    title: values.title,
    description: values.description,
    content: fields.content ? values.content : null,
    language: fields.language ? values.language : null,
    url: fields.url ? values.url : null,
    file: fields.file ? file : null,
    tags: parseTagsInput(values.tags),
    collectionIds,
  };
}

interface NewItemFormProps {
  defaultType: CreatableItemType;
  isPending: boolean;
  startTransition: TransitionStartFunction;
  onCreated: () => void;
}

/** The New item dialog's form; it unmounts when the dialog closes, so each opening starts empty. */
export function NewItemForm({ defaultType, isPending, startTransition, onCreated }: NewItemFormProps) {
  const router = useRouter();
  const formId = useId();
  const [typeName, setTypeName] = useState<CreatableItemType>(defaultType);
  const [fieldErrors, setFieldErrors] = useState<CreateItemFieldErrors>({});
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const form = useItemFormValues(EMPTY_ITEM_FORM_VALUES, {
    formId,
    fieldErrors,
    readOnly: isPending,
  });
  const upload = useDraftUpload();
  const uploadKind = isUploadKind(typeName) ? typeName : null;

  function handleTypeChange(next: CreatableItemType) {
    if (next !== typeName) upload.clear();
    setTypeName(next);
    setFieldErrors({});
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || upload.uploading) return;

    const input = toCreateItemInput(typeName, form.values, upload.file, collectionIds);
    const parsed = createItemSchema.safeParse(input);
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setFieldErrors({});

    startTransition(async () => {
      const result = await createItem(input);
      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      upload.markCreated();
      toast.success("Item created");
      onCreated();
      router.refresh();
    });
  }

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col gap-4">
      <div className="-mx-4 flex min-h-0 flex-col gap-4 overflow-y-auto px-4 [scrollbar-gutter:stable]">
        <ItemTypePicker
          labelId={`${formId}-type`}
          value={typeName}
          disabled={isPending}
          onChange={handleTypeChange}
        />

        {uploadKind && (
          <Field id={`${formId}-file`} label={uploadKind === "image" ? "Image" : "File"} errors={fieldErrors.file}>
            <FileUpload
              key={uploadKind}
              id={`${formId}-file`}
              kind={uploadKind}
              value={upload.file}
              onChange={upload.setFile}
              onUploadingChange={upload.setUploading}
              disabled={isPending}
              invalid={Boolean(fieldErrors.file?.length)}
              describedBy={fieldErrors.file?.length ? `${formId}-file-error` : undefined}
            />
          </Field>
        )}

        <ItemFormFields
          formId={formId}
          typeName={typeName}
          {...form}
          fieldErrors={fieldErrors}
          disabled={isPending}
          fileName={upload.file?.fileName}
          collectionIds={collectionIds}
          onCollectionsChange={setCollectionIds}
          urlRequired
        />
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isPending || upload.uploading}>
          {isPending ? "Creating…" : upload.uploading ? "Uploading…" : "Create item"}
        </Button>
      </DialogFooter>
    </form>
  );
}
