"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type SubmitEvent, type TransitionStartFunction } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { createCollection, updateCollection, type CreateCollectionFieldErrors } from "@/actions/collections";
import { ItemFormField as Field } from "@/components/items/ItemFormField";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createCollectionSchema } from "@/lib/validations/collections";

interface FormValues {
  name: string;
  description: string;
}

/** The collection being edited; the form creates a new collection without one. */
export interface EditableCollection {
  id: string;
  name: string;
  description: string | null;
}

interface CollectionFormProps {
  collection?: EditableCollection;
  isPending: boolean;
  startTransition: TransitionStartFunction;
  onSaved: () => void;
}

/**
 * The New / Edit collection dialogs' form; it unmounts when its dialog closes,
 * so each opening starts from the collection's saved values (or empty).
 */
export function CollectionForm({ collection, isPending, startTransition, onSaved }: CollectionFormProps) {
  const router = useRouter();
  const formId = useId();
  const [values, setValues] = useState<FormValues>({
    name: collection?.name ?? "",
    description: collection?.description ?? "",
  });
  const [fieldErrors, setFieldErrors] = useState<CreateCollectionFieldErrors>({});
  const isEditing = Boolean(collection);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const parsed = createCollectionSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setFieldErrors({});

    startTransition(async () => {
      const result = collection ? await updateCollection(collection.id, values) : await createCollection(values);
      if (!result.success) {
        setFieldErrors(result.fieldErrors ?? {});
        toast.error(result.error);
        return;
      }
      toast.success(isEditing ? "Collection updated" : "Collection created");
      onSaved();
      router.refresh();
    });
  }

  function inputProps(name: keyof FormValues) {
    const id = `${formId}-${name}`;
    const hasError = Boolean(fieldErrors[name]?.length);
    return {
      id,
      name,
      value: values[name],
      onChange: (event: { target: { value: string } }) =>
        setValues((current) => ({ ...current, [name]: event.target.value })),
      readOnly: isPending,
      "aria-invalid": hasError || undefined,
      "aria-describedby": hasError ? `${id}-error` : undefined,
    };
  }

  const submitLabel = isEditing ? "Save changes" : "Create collection";
  const pendingLabel = isEditing ? "Saving…" : "Creating…";

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field id={`${formId}-name`} label="Name" errors={fieldErrors.name}>
        <Input {...inputProps("name")} placeholder="React Patterns" required autoFocus />
      </Field>

      <Field id={`${formId}-description`} label="Description" errors={fieldErrors.description}>
        <Textarea {...inputProps("description")} placeholder="What goes in this collection?" rows={3} />
      </Field>

      <DialogFooter>
        <Button type="submit" disabled={isPending}>
          {isPending ? pendingLabel : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
