import type { UploadKind } from "@/lib/uploads";
import type { UploadedFile } from "@/types/item";

const UPLOAD_ENDPOINT = "/api/upload";
const GENERIC_UPLOAD_ERROR = "Could not upload the file. Please try again.";

export class UploadAbortedError extends Error {
  constructor() {
    super("Upload cancelled");
    this.name = "UploadAbortedError";
  }
}

interface UploadOptions {
  /** 0–100 as the browser sends the file. */
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

function readError(xhr: XMLHttpRequest): string {
  try {
    const body = JSON.parse(xhr.responseText) as { error?: unknown };
    if (typeof body.error === "string") return body.error;
  } catch {
    // Not JSON; fall through to the generic message.
  }
  return GENERIC_UPLOAD_ERROR;
}

/**
 * Posts one file to `POST /api/upload`. Uses XMLHttpRequest because `fetch` can't report
 * upload progress. Rejects with the server's message, or `UploadAbortedError` when aborted.
 */
export function uploadFile(file: File, kind: UploadKind, { onProgress, signal }: UploadOptions = {}) {
  return new Promise<UploadedFile>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const body = new FormData();
    body.append("kind", kind);
    body.append("file", file);

    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    });
    xhr.addEventListener("load", () => {
      if (xhr.status === 201) {
        try {
          resolve(JSON.parse(xhr.responseText) as UploadedFile);
        } catch {
          reject(new Error(GENERIC_UPLOAD_ERROR));
        }
        return;
      }
      reject(new Error(readError(xhr)));
    });
    xhr.addEventListener("error", () => reject(new Error(GENERIC_UPLOAD_ERROR)));
    xhr.addEventListener("abort", () => reject(new UploadAbortedError()));

    if (signal?.aborted) {
      reject(new UploadAbortedError());
      return;
    }
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });

    xhr.open("POST", UPLOAD_ENDPOINT);
    xhr.send(body);
  });
}

/** Best effort: removes a draft upload no item uses; survives the page or dialog closing. */
export function discardUpload(key: string): void {
  void fetch(UPLOAD_ENDPOINT, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key }),
    keepalive: true,
  }).catch(() => {
    // A leftover draft file only costs storage; nothing to tell the user.
  });
}
