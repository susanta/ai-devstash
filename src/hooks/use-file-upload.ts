"use client";

import { useEffect, useRef, useState } from "react";

import { discardUpload, uploadFile, UploadAbortedError } from "@/lib/upload-client";
import { validateUpload, type UploadKind } from "@/lib/uploads";
import type { UploadedFile } from "@/types/item";

export type FileUploadStatus =
  | { state: "idle" }
  | { state: "uploading"; progress: number }
  | { state: "error"; message: string };

/** A local blob preview of the chosen image, shown while (and after) it uploads. */
export interface FileUploadPreview {
  url: string;
  name: string;
  size: number;
}

interface UseFileUploadOptions {
  kind: UploadKind;
  /** The finished upload, or null. */
  value: UploadedFile | null;
  onChange: (file: UploadedFile | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
}

/**
 * Upload state for one file input: validates and sends a chosen file to R2 with progress,
 * cancels a running upload when replaced, removed or unmounted, discards a replaced draft,
 * and keeps an image preview whose blob URL is revoked when it changes.
 */
export function useFileUpload({ kind, value, onChange, onUploadingChange }: UseFileUploadOptions) {
  const [status, setStatus] = useState<FileUploadStatus>({ state: "idle" });
  const [preview, setPreview] = useState<FileUploadPreview | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  function startUpload(file: File): AbortController {
    abortRef.current?.abort();
    if (value) {
      discardUpload(value.key);
      onChange(null);
    }
    const controller = new AbortController();
    abortRef.current = controller;
    setPreview(kind === "image" ? { url: URL.createObjectURL(file), name: file.name, size: file.size } : null);
    setStatus({ state: "uploading", progress: 0 });
    onUploadingChange?.(true);
    return controller;
  }

  async function upload(file: File) {
    const validation = validateUpload(file, kind);
    if (!validation.ok) {
      setStatus({ state: "error", message: validation.error });
      return;
    }

    const controller = startUpload(file);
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
        onUploadingChange?.(false);
      }
    }
  }

  /** Cancels a running upload, or discards the finished one. */
  function remove() {
    abortRef.current?.abort();
    abortRef.current = null;
    onUploadingChange?.(false);
    if (value) discardUpload(value.key);
    onChange(null);
    setPreview(null);
    setStatus({ state: "idle" });
  }

  return { status, preview, uploading: status.state === "uploading", upload, remove };
}
