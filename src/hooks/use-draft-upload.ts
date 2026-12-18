"use client";

import { useEffect, useRef, useState } from "react";

import { discardUpload } from "@/lib/upload-client";
import type { UploadedFile } from "@/types/item";

/**
 * A form's uploaded file. A file that never became an item (type switched, dialog
 * closed) is discarded from R2; `markCreated` keeps it once the item exists.
 */
export function useDraftUpload() {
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
