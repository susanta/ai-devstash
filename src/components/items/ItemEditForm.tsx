"use client";

import { useRouter } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { toast } from "sonner";

import { updateItemFromForm, type UpdateItemFieldErrors, type UpdateItemResult } from "@/actions/items";
import { CodeEditor } from "@/components/items/CodeEditor";
import { ItemCollectionsSection, ItemDetailsList } from "@/components/items/ItemDrawerBody";
import { ItemFormField as Field } from "@/components/items/ItemFormField";
import { ItemTypeBadge } from "@/components/items/ItemTypeBadge";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { getItemTypeFields } from "@/lib/constants/item-types";
import type { ItemDetail } from "@/types/item";

/** Result of the last save, or null before the first one. */
type FormState = UpdateItemResult | null;

interface ItemEditFormProps {
  item: ItemDetail;
  onCancel: () => void;
  onSaved: (item: ItemDetail) => void;
}

interface FormValues {
  title: string;
  description: string;
  content: string;
  language: string;
  url: string;
  tags: string;
}

function toFormValues(item: ItemDetail): FormValues {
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
  const [values, setValues] = useState(() => toFormValues(item));
  const fields = getItemTypeFields(item.typeName);
  // Types with a language field (snippet, command) are code and get the Monaco editor.
  const isCodeType = fields.language;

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

  function inputProps(name: keyof FormValues) {
    const hasError = Boolean(fieldErrors[name]?.length);
    return {
      id: `${formId}-${name}`,
      name,
      value: values[name],
      onChange: (event: { target: { value: string } }) =>
        setValues((current) => ({ ...current, [name]: event.target.value })),
      readOnly: isSaving,
      "aria-invalid": hasError || undefined,
      "aria-describedby": hasError ? `${formId}-${name}-error` : undefined,
    };
  }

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

        <Field id={`${formId}-description`} label="Description" errors={fieldErrors.description}>
          <Textarea {...inputProps("description")} rows={2} />
        </Field>

        {fields.content && (
          <Field id={`${formId}-content`} label="Content" errors={fieldErrors.content}>
            {isCodeType ? (
              <CodeEditor
                name="content"
                value={values.content}
                language={values.language}
                onChange={(content) => setValues((current) => ({ ...current, content }))}
                readOnly={isSaving}
                ariaLabel="Content"
                invalid={Boolean(fieldErrors.content?.length)}
              />
            ) : (
              <MarkdownEditor
                id={`${formId}-content`}
                name="content"
                value={values.content}
                onChange={(content) => setValues((current) => ({ ...current, content }))}
                readOnly={isSaving}
                ariaLabel="Content"
                ariaDescribedBy={fieldErrors.content?.length ? `${formId}-content-error` : undefined}
                invalid={Boolean(fieldErrors.content?.length)}
              />
            )}
          </Field>
        )}

        {fields.language && (
          <Field id={`${formId}-language`} label="Language" errors={fieldErrors.language}>
            <Input {...inputProps("language")} placeholder="typescript" />
          </Field>
        )}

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

        <ItemCollectionsSection collections={item.collections} />
        <ItemDetailsList item={item} showLanguage={!fields.language} />
      </form>
    </>
  );
}
