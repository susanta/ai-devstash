"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
  type SubmitEvent,
  type TransitionStartFunction,
} from "react";
import { toast } from "sonner";
import { z } from "zod";

import { createItem, type CreateItemFieldErrors } from "@/actions/items";
import { CodeEditor } from "@/components/items/CodeEditor";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormField as Field } from "@/components/items/ItemFormField";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CREATABLE_ITEM_TYPES,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
  getItemTypeFields,
  type CreatableItemType,
} from "@/lib/constants/item-types";
import { discardUpload } from "@/lib/upload-client";
import { isUploadKind } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import { createItemSchema, parseTagsInput, type CreateItemInput } from "@/lib/validations/items";
import type { UploadedFile } from "@/types/item";

interface FormValues {
  title: string;
  description: string;
  content: string;
  language: string;
  url: string;
  tags: string;
}

const EMPTY_VALUES: FormValues = { title: "", description: "", content: "", language: "", url: "", tags: "" };

/** Builds the action input; fields the chosen type doesn't have are sent as null. */
function toCreateItemInput(
  typeName: CreatableItemType,
  values: FormValues,
  file: UploadedFile | null,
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
  };
}

/**
 * The dialog's uploaded file. A file that never became an item (type switched, dialog
 * closed) is discarded from R2; `markCreated` keeps it once the item exists.
 */
function useDraftUpload() {
  const [file, setFile] = useState<UploadedFile | null>(null);
  const [uploading, setUploading] = useState(false);
  const draftRef = useRef<UploadedFile | null>(null);

  useEffect(() => {
    draftRef.current = file;
  }, [file]);
  useEffect(() => () => {
    if (draftRef.current) discardUpload(draftRef.current.key);
  }, []);

  function clear() {
    if (file) discardUpload(file.key);
    setFile(null);
  }

  function markCreated() {
    draftRef.current = null;
  }

  return { file, setFile, uploading, setUploading, clear, markCreated };
}

interface TypePickerProps {
  labelId: string;
  value: CreatableItemType;
  onChange: (typeName: CreatableItemType) => void;
  disabled: boolean;
}

function TypePicker({ labelId, value, onChange, disabled }: TypePickerProps) {
  return (
    <div className="space-y-1.5">
      <Label id={labelId}>Type</Label>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2">
        {CREATABLE_ITEM_TYPES.map((typeName) => {
          const Icon = ITEM_TYPE_ICONS[typeName];
          const selected = typeName === value;
          return (
            <Button
              key={typeName}
              type="button"
              role="radio"
              aria-checked={selected}
              variant={selected ? "secondary" : "outline"}
              size="sm"
              disabled={disabled}
              onClick={() => onChange(typeName)}
              className={cn("capitalize", selected && "ring-1 ring-ring")}
            >
              <Icon className={ITEM_TYPE_TEXT_COLORS[typeName]} />
              {typeName}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

interface NewItemFormProps {
  defaultType: CreatableItemType;
  isPending: boolean;
  startTransition: TransitionStartFunction;
  onCreated: () => void;
}

/** The dialog's form; it unmounts when the dialog closes, so each opening starts empty. */
function NewItemForm({ defaultType, isPending, startTransition, onCreated }: NewItemFormProps) {
  const router = useRouter();
  const formId = useId();
  const [typeName, setTypeName] = useState<CreatableItemType>(defaultType);
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [fieldErrors, setFieldErrors] = useState<CreateItemFieldErrors>({});
  const upload = useDraftUpload();
  const fields = getItemTypeFields(typeName);
  const uploadKind = isUploadKind(typeName) ? typeName : null;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending || upload.uploading) return;

    const input = toCreateItemInput(typeName, values, upload.file);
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

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-col gap-4">
      <div className="-mx-4 flex min-h-0 flex-col gap-4 overflow-y-auto px-4">
        <TypePicker
          labelId={`${formId}-type`}
          value={typeName}
          disabled={isPending}
          onChange={(next) => {
            if (next !== typeName) upload.clear();
            setTypeName(next);
            setFieldErrors({});
          }}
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

        <Field id={`${formId}-description`} label="Description" errors={fieldErrors.description}>
          <Textarea {...inputProps("description")} rows={2} />
        </Field>

        {fields.url && (
          <Field id={`${formId}-url`} label="URL" errors={fieldErrors.url}>
            <Input {...inputProps("url")} type="url" placeholder="https://" required />
          </Field>
        )}

        {fields.content && (
          <Field id={`${formId}-content`} label="Content" errors={fieldErrors.content}>
            {fields.language ? (
              <CodeEditor
                value={values.content}
                language={values.language}
                onChange={(content) => setValues((current) => ({ ...current, content }))}
                readOnly={isPending}
                ariaLabel="Content"
                invalid={Boolean(fieldErrors.content?.length)}
              />
            ) : (
              <MarkdownEditor
                id={`${formId}-content`}
                value={values.content}
                onChange={(content) => setValues((current) => ({ ...current, content }))}
                readOnly={isPending}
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

        <Field id={`${formId}-tags`} label="Tags" errors={fieldErrors.tags} hint="Separate tags with commas.">
          <Input {...inputProps("tags")} placeholder="react, hooks" />
        </Field>
      </div>

      <DialogFooter>
        <Button type="submit" disabled={isPending || upload.uploading}>
          {isPending ? "Creating…" : upload.uploading ? "Uploading…" : "Create item"}
        </Button>
      </DialogFooter>
    </form>
  );
}

interface NewItemDialogProps {
  /** Type selected when the dialog opens; the picker can still change it. */
  defaultType?: CreatableItemType;
  /** Trigger text; when omitted the trigger reads "New item" and hides its text on small screens. */
  triggerLabel?: string;
}

/** "New item" button (top bar, or a type-specific add button) and its create dialog. */
export function NewItemDialog({ defaultType = "snippet", triggerLabel }: NewItemDialogProps) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && setOpen(next)}>
      <DialogTrigger render={<Button size="lg" />}>
        <Plus />
        {triggerLabel ? <span>{triggerLabel}</span> : <span className="hidden sm:inline">New item</span>}
      </DialogTrigger>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          <DialogDescription>Save a snippet, prompt, command, note, link, file or image.</DialogDescription>
        </DialogHeader>
        <NewItemForm
          defaultType={defaultType}
          isPending={isPending}
          startTransition={startTransition}
          onCreated={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
