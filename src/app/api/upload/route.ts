import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { getSessionUserId } from "@/lib/auth/session";
import { UPLOADS_PRO_ERROR, hasProAccess } from "@/lib/billing/usage-limits";
import { isFileKeyInUse } from "@/lib/db/items";
import { deleteFromR2, uploadToR2 } from "@/lib/r2";
import { checkRateLimit, getRateLimitMessage, getRetryAfterSeconds } from "@/lib/rate-limit";
import {
  UPLOAD_RULES,
  buildUploadKey,
  isUploadKind,
  isUserUploadKey,
  matchesFileSignature,
  sanitizeFileName,
  validateUpload,
} from "@/lib/uploads";
import type { UploadedFile } from "@/types/item";

/** Room for the multipart boundaries and the `kind` field on top of the largest file. */
const MULTIPART_OVERHEAD_BYTES = 64 * 1024;
const MAX_REQUEST_BYTES = UPLOAD_RULES.file.maxBytes + MULTIPART_OVERHEAD_BYTES;

function error(message: string, status: number, headers?: HeadersInit) {
  return NextResponse.json({ error: message }, { status, headers });
}

/**
 * Stores one file or image for the signed-in user in R2 and returns its key, name and size.
 * The item is created afterwards by the `createItem` action, which only accepts the user's own keys.
 * Body: multipart form with `file` and `kind` ("image" or "file").
 */
export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return error("You need to be signed in to upload files.", 401);

  // Before the rate limit, so free users don't spend their upload quota. No-op while gating is off.
  try {
    if (!(await hasProAccess(userId))) return error(UPLOADS_PRO_ERROR, 403);
  } catch (lookupError) {
    console.error("Checking Pro access for upload failed", lookupError);
    return error("Could not upload the file. Please try again.", 500);
  }

  const limit = await checkRateLimit("upload", userId);
  if (!limit.success) {
    return error(getRateLimitMessage(limit.reset), 429, {
      "Retry-After": String(getRetryAfterSeconds(limit.reset)),
    });
  }

  const contentLength = Number(request.headers.get("content-length"));
  if (contentLength > MAX_REQUEST_BYTES) return error("File is too large.", 413);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return error("Send the file as multipart form data.", 400);
  }

  const kind = formData.get("kind");
  const file = formData.get("file");
  if (!isUploadKind(kind)) return error("Choose a file or image upload.", 400);
  if (!(file instanceof File)) return error("Choose a file to upload.", 400);

  const validation = validateUpload(file, kind);
  if (!validation.ok) return error(validation.error, 400);

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (!matchesFileSignature(validation.extension, bytes)) {
      return error("The file's contents don't match its type.", 400);
    }

    const key = buildUploadKey(userId, randomUUID(), validation.extension);
    await uploadToR2(key, bytes, validation.contentType);

    const uploaded: UploadedFile = { key, fileName: sanitizeFileName(file.name), fileSize: file.size };
    return NextResponse.json(uploaded, { status: 201 });
  } catch (uploadError) {
    console.error("Upload to R2 failed", uploadError);
    return error("Could not upload the file. Please try again.", 500);
  }
}

/**
 * Throws away a draft upload (removed, replaced, or the dialog closed before the item was
 * created). Only the user's own keys, and never one an item already uses. Body: `{ key }`.
 */
export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) return error("Unauthorized", 401);

  let key: unknown;
  try {
    ({ key } = await request.json());
  } catch {
    return error("Send the upload key as JSON.", 400);
  }
  if (typeof key !== "string" || !isUserUploadKey(userId, key)) return error("Upload not found.", 404);

  try {
    if (!(await isFileKeyInUse(key))) await deleteFromR2(key);
    return new Response(null, { status: 204 });
  } catch (deleteError) {
    console.error("Discarding upload failed", { key }, deleteError);
    return error("Could not discard the upload.", 500);
  }
}
