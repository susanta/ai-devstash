"use client";

import { File as FileIcon, ImageIcon, Upload, X } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";

import { Button } from "@/components/ui/button";
import { discardUpload, uploadFile, UploadAbortedError } from "@/lib/upload-client";
import { UPLOAD_RULES, formatFileSize, getAcceptAttribute, validateUpload, type UploadKind } from "@/lib/uploads";
import { cn } from "@/lib/utils";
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

type Status = { state: "idle" } | { state: "uploading"; progress: number } | { state: "error"; message: string };

function UploadProgress({ progress }: { progress: number }) {
  return (
    <div className="space-y-1">
      <progress
        value={progress}
        max={100}
        aria-label="Upload progress"
        className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary [&::-webkit-progress-value]:transition-[width] [&::-webkit-progress-value]:duration-150"
      />
      <p className="text-xs text-muted-foreground">Uploading… {progress}%</p>
    </div>
  );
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
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const [dragging, setDragging] = useState(false);
  const [preview, setPreview] = useState<{ url: string; name: string; size: number } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const uploading = status.state === "uploading";
  const rule = UPLOAD_RULES[kind];

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  function setUploading(next: boolean) {
    onUploadingChange?.(next);
  }

  async function handleFile(file: File) {
    const validation = validateUpload(file, kind);
    if (!validation.ok) {
      setStatus({ state: "error", message: validation.error });
      return;
    }

    abortRef.current?.abort();
    if (value) {
      discardUpload(value.key);
      onChange(null);
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setPreview(kind === "image" ? { url: URL.createObjectURL(file), name: file.name, size: file.size } : null);
    setStatus({ state: "uploading", progress: 0 });
    setUploading(true);

    try {
      const uploaded = await uploadFile(file, kind, {
        signal: controller.signal,
        onProgress: (progress) => setStatus({ state: "uploading", progress }),
      });
      onChange(uploaded);
      setStatus({ state: "idle" });
    } catch (error) {
      if (error instanceof UploadAbortedError) return;
      setPreview(null);
      setStatus({ state: "error", message: error instanceof Error ? error.message : "Upload failed." });
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setUploading(false);
      }
    }
  }

  function handleRemove() {
    abortRef.current?.abort();
    abortRef.current = null;
    setUploading(false);
    if (value) discardUpload(value.key);
    onChange(null);
    setPreview(null);
    setStatus({ state: "idle" });
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files[0];
    if (file) void handleFile(file);
  }

  const Icon = kind === "image" ? ImageIcon : FileIcon;
  const shown = value ?? (preview && { fileName: preview.name, fileSize: preview.size });

  return (
    <div className="space-y-2">
      {shown ? (
        <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
          {preview ? (
            // A local blob: preview of the chosen image; next/image can't optimize blob URLs.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview.url} alt="" className="size-16 shrink-0 rounded-md border object-cover" />
          ) : (
            <div className="flex size-16 shrink-0 items-center justify-center rounded-md border bg-background">
              <Icon className="size-6 text-muted-foreground" />
            </div>
          )}
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="truncate text-sm font-medium">{shown.fileName}</p>
              <p className="text-xs text-muted-foreground">{formatFileSize(shown.fileSize)}</p>
            </div>
            {status.state === "uploading" && <UploadProgress progress={status.progress} />}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={handleRemove}
            disabled={disabled}
            aria-label={uploading ? "Cancel upload" : "Remove file"}
          >
            <X />
          </Button>
        </div>
      ) : (
        <label
          htmlFor={id}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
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
            {getAcceptAttribute(kind).replaceAll(",", ", ")} · up to {formatFileSize(rule.maxBytes)}
          </span>
        </label>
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
          if (file) void handleFile(file);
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
