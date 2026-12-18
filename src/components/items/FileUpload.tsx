"use client";

import { useRef } from "react";

import { UploadDropZone } from "@/components/items/UploadDropZone";
import { UploadedFileSummary } from "@/components/items/UploadedFileSummary";
import { useFileUpload } from "@/hooks/use-file-upload";
import { getAcceptAttribute, type UploadKind } from "@/lib/uploads";
import type { UploadedFile } from "@/types/item";

interface FileUploadProps {
  id: string;
  kind: UploadKind;
  /** The finished upload, or null. */
  value: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
  /** Lets the form block submitting while a file is still being sent. */
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

/** Drag-and-drop (or browse) upload to R2 with progress, an image preview and file info. */
export function FileUpload({
  id,
  kind,
  value,
  onChange,
  onUploadingChange,
  disabled = false,
  invalid = false,
  describedBy,
}: FileUploadProps) {
  const { status, preview, uploading, upload, remove } = useFileUpload({
    kind,
    value,
    onChange,
    onUploadingChange,
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const shown = value ?? (preview && { fileName: preview.name, fileSize: preview.size });

  function handleRemove() {
    remove();
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-2">
      {shown ? (
        <UploadedFileSummary
          kind={kind}
          fileName={shown.fileName}
          fileSize={shown.fileSize}
          previewUrl={preview?.url ?? null}
          progress={status.state === "uploading" ? status.progress : null}
          onRemove={handleRemove}
          disabled={disabled}
        />
      ) : (
        <UploadDropZone
          inputId={id}
          kind={kind}
          onFile={(file) => void upload(file)}
          disabled={disabled}
          invalid={invalid}
        />
      )}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={getAcceptAttribute(kind)}
        disabled={disabled || uploading}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />

      {status.state === "error" && (
        <p role="alert" className="text-xs text-destructive">
          {status.message}
        </p>
      )}
    </div>
  );
}
