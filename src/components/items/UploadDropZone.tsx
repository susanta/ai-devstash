"use client";

import { Upload } from "lucide-react";
import { useState, type DragEvent } from "react";

import { UPLOAD_RULES, formatFileSize, getAcceptAttribute, type UploadKind } from "@/lib/uploads";
import { cn } from "@/lib/utils";

interface UploadDropZoneProps {
  /** Id of the hidden file input this label opens. */
  inputId: string;
  kind: UploadKind;
  onFile: (file: File) => void;
  disabled: boolean;
  invalid: boolean;
}

/** Dashed drop area (a label for the hidden file input) with the accepted types and size limit. */
export function UploadDropZone({ inputId, kind, onFile, disabled, invalid }: UploadDropZoneProps) {
  const [dragging, setDragging] = useState(false);

  function handleDragOver(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    if (!disabled) setDragging(true);
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-8 text-center transition-colors",
        "hover:bg-muted/40 has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
        dragging && "border-primary bg-primary/5",
        invalid && "border-destructive",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      <Upload className="size-6 text-muted-foreground" />
      <span className="text-sm">
        <span className="font-medium">Drop {kind === "image" ? "an image" : "a file"} here</span> or click to
        browse
      </span>
      <span className="text-xs text-muted-foreground">
        {getAcceptAttribute(kind).replaceAll(",", ", ")} · up to {formatFileSize(UPLOAD_RULES[kind].maxBytes)}
      </span>
    </label>
  );
}
