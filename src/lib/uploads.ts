/**
 * Upload rules for file and image items, shared by the FileUpload component (early feedback)
 * and the upload API route (the check that counts). Safe to import on the client.
 */

export const UPLOAD_KINDS = ["image", "file"] as const;
export type UploadKind = (typeof UPLOAD_KINDS)[number];

const MB = 1024 * 1024;

interface UploadRule {
  maxBytes: number;
  /** Extension (lowercase, no dot) → the MIME type we store and serve it as. */
  extensions: Readonly<Record<string, string>>;
  /** MIME types a browser may report for these files. */
  mimeTypes: ReadonlySet<string>;
}

export const UPLOAD_RULES: Readonly<Record<UploadKind, UploadRule>> = {
  image: {
    maxBytes: 5 * MB,
    extensions: {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
    },
    mimeTypes: new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/svg+xml"]),
  },
  file: {
    maxBytes: 10 * MB,
    extensions: {
      pdf: "application/pdf",
      txt: "text/plain",
      md: "text/markdown",
      json: "application/json",
      yaml: "application/x-yaml",
      yml: "application/x-yaml",
      xml: "application/xml",
      csv: "text/csv",
      toml: "application/toml",
      ini: "text/plain",
    },
    mimeTypes: new Set([
      "application/pdf",
      "text/plain",
      "text/markdown",
      "application/json",
      "application/x-yaml",
      "text/yaml",
      "application/xml",
      "text/xml",
      "text/csv",
      "application/toml",
    ]),
  },
};

/** Types browsers send when they don't know a file (common for .md, .yaml, .toml, .ini). */
const UNKNOWN_MIME_TYPES: ReadonlySet<string> = new Set(["", "application/octet-stream"]);

export function isUploadKind(value: unknown): value is UploadKind {
  return typeof value === "string" && (UPLOAD_KINDS as readonly string[]).includes(value);
}

/** Lowercase extension without the dot; empty when the name has none. */
export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot > 0 ? fileName.slice(dot + 1).toLowerCase() : "";
}

/** The `accept` attribute for a file input of this kind, e.g. ".png,.jpg,…". */
export function getAcceptAttribute(kind: UploadKind): string {
  return Object.keys(UPLOAD_RULES[kind].extensions)
    .map((extension) => `.${extension}`)
    .join(",");
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

export interface UploadCandidate {
  name: string;
  size: number;
  /** MIME type the browser reported; often empty for text formats. */
  type: string;
}

export type UploadValidation =
  | { ok: true; extension: string; contentType: string }
  | { ok: false; error: string };

/**
 * Checks a file against the kind's size, extension and MIME rules. The extension decides
 * the stored content type; a reported MIME type must also be allowed unless the browser
 * didn't know it.
 */
export function validateUpload(file: UploadCandidate, kind: UploadKind): UploadValidation {
  const rule = UPLOAD_RULES[kind];
  const label = kind === "image" ? "Image" : "File";

  if (file.size <= 0) return { ok: false, error: `${label} is empty.` };
  if (file.size > rule.maxBytes) {
    return { ok: false, error: `${label} must be at most ${formatFileSize(rule.maxBytes)}.` };
  }

  const extension = getFileExtension(file.name);
  const contentType = rule.extensions[extension];
  if (!contentType) {
    const allowed = Object.keys(rule.extensions).map((ext) => `.${ext}`).join(", ");
    return { ok: false, error: `${label} type not allowed. Use ${allowed}.` };
  }

  const reported = file.type.trim().toLowerCase();
  if (!UNKNOWN_MIME_TYPES.has(reported) && !rule.mimeTypes.has(reported)) {
    return { ok: false, error: `${label} type not allowed.` };
  }

  return { ok: true, extension, contentType };
}

/** Leading bytes of binary formats; text formats (and SVG) have no fixed signature. */
const FILE_SIGNATURES: Readonly<Record<string, readonly (readonly number[])[]>> = {
  png: [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  jpg: [[0xff, 0xd8, 0xff]],
  jpeg: [[0xff, 0xd8, 0xff]],
  gif: [
    [0x47, 0x49, 0x46, 0x38, 0x37, 0x61],
    [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
  ],
  webp: [[0x52, 0x49, 0x46, 0x46]], // "RIFF"; "WEBP" follows at offset 8
  pdf: [[0x25, 0x50, 0x44, 0x46, 0x2d]], // "%PDF-"
};

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return signature.every((byte, index) => bytes[offset + index] === byte);
}

/** Whether the content looks like its extension says (checked for binary formats only). */
export function matchesFileSignature(extension: string, bytes: Uint8Array): boolean {
  const signatures = FILE_SIGNATURES[extension];
  if (!signatures) return true;
  const matches = signatures.some((signature) => startsWith(bytes, signature));
  if (extension === "webp") return matches && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
  return matches;
}

const FILE_NAME_MAX_LENGTH = 200;

/**
 * The name we keep and offer on download: no folders, no control characters,
 * trimmed to 200 characters with the extension kept.
 */
export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim();
  if (cleaned.length <= FILE_NAME_MAX_LENGTH) return cleaned || "file";

  const extension = getFileExtension(cleaned);
  const suffix = extension ? `.${extension}` : "";
  return cleaned.slice(0, FILE_NAME_MAX_LENGTH - suffix.length) + suffix;
}

/** Content type for serving a stored file, from its original name; unknown → octet-stream. */
export function getContentTypeForFileName(fileName: string): string {
  const extension = getFileExtension(fileName);
  return (
    UPLOAD_RULES.image.extensions[extension] ??
    UPLOAD_RULES.file.extensions[extension] ??
    "application/octet-stream"
  );
}

/**
 * `Content-Disposition` for a download: an ASCII fallback name plus the UTF-8 name
 * (RFC 6266 / 5987), so quotes or non-Latin characters can't break the header.
 */
export function buildContentDisposition(type: "inline" | "attachment", fileName: string): string {
  const fallback = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "file";
  const encoded = encodeURIComponent(fileName).replace(/['()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

/** R2 keys are scoped to the user, so an item can only point at its owner's uploads. */
export function getUserUploadPrefix(userId: string): string {
  return `uploads/${userId}/`;
}

export function buildUploadKey(userId: string, id: string, extension: string): string {
  return `${getUserUploadPrefix(userId)}${id}.${extension}`;
}

/** Whether a key is one of this user's uploads (no path tricks). */
export function isUserUploadKey(userId: string, key: string): boolean {
  const prefix = getUserUploadPrefix(userId);
  return key.startsWith(prefix) && /^[A-Za-z0-9-]+\.[a-z0-9]+$/.test(key.slice(prefix.length));
}
