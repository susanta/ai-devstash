"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type SubmitEvent, type TransitionStartFunction } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { createItem, type CreateItemFieldErrors } from "@/actions/items";
import { AiDescriptionButton } from "@/components/items/AiDescriptionButton";
import { AiTagSuggestions } from "@/components/items/AiTagSuggestions";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemCollectionsPicker } from "@/components/items/ItemCollectionsPicker";
import { ItemContentField } from "@/components/items/ItemContentField";
import { ItemFormField as Field } from "@/components/items/ItemFormField";
import { ItemLanguageField } from "@/components/items/ItemLanguageField";
import { ItemTypePicker } from "@/components/items/ItemTypePicker";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useDraftUpload } from "@/hooks/use-draft-upload";
import { EMPTY_ITEM_FORM_VALUES, useItemFormValues } from "@/hooks/use-item-form-values";
import { getItemTypeFields, type CreatableItemType } from "@/lib/constants/item-types";
import { isUploadKind } from "@/lib/uploads";
import { canGenerateDescription, canSuggestTags, toAutoTagInput, toDescriptionInput } from "@/lib/validations/ai";
import { addTagToInput, createItemSchema, parseTagsInput, type CreateItemInput } from "@/lib/validations/items";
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
  const { values, setValue, inputProps } = useItemFormValues(EMPTY_ITEM_FORM_VALUES, {
    formId,
    fieldErrors,
    readOnly: isPending,
  });
  const upload = useDraftUpload();
  const fields = getItemTypeFields(typeName);
  const uploadKind = isUploadKind(typeName) ? typeName : null;

  function handleTypeChange(next: CreatableItemType) {
    if (next !== typeName) upload.clear();
    setTypeName(next);
    setFieldErrors({});
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || upload.uploading) return;

    const input = toCreateItemInput(typeName, values, upload.file, collectionIds);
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
              getInput={() => toDescriptionInput(typeName, values, upload.file?.fileName)}
              canGenerate={canGenerateDescription(typeName, values, upload.file?.fileName)}
              hasDescription={Boolean(values.description.trim())}
              onGenerated={(description) => setValue("description", description)}
              disabled={isPending}
            />
          }
        >
          <Textarea {...inputProps("description")} rows={2} />
        </Field>

        {fields.url && (
          <Field id={`${formId}-url`} label="URL" errors={fieldErrors.url}>
            <Input {...inputProps("url")} type="url" placeholder="https://" required />
          </Field>
        )}

        {fields.language && (
          <ItemLanguageField
            formId={formId}
            value={values.language}
            onChange={(language) => setValue("language", language)}
            disabled={isPending}
            errors={fieldErrors.language}
          />
        )}

        <ItemContentField
          formId={formId}
          typeName={typeName}
          value={values.content}
          language={values.language}
          onChange={(content) => setValue("content", content)}
          readOnly={isPending}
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
          disabled={isPending}
        />

        <ItemCollectionsPicker
          id={`${formId}-collections`}
          value={collectionIds}
          onChange={setCollectionIds}
          disabled={isPending}
          errors={fieldErrors.collectionIds}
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
