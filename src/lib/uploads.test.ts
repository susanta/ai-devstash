import { describe, expect, it } from "vitest";

import {
  buildContentDisposition,
  buildUploadKey,
  getContentTypeForFileName,
  getFileExtension,
  isUserUploadKey,
  matchesFileSignature,
  sanitizeFileName,
  validateUpload,
} from "@/lib/uploads";

const MB = 1024 * 1024;

describe("validateUpload", () => {
  it("accepts an allowed image and stores it under the extension's type", () => {
    expect(validateUpload({ name: "Logo.PNG", size: 1000, type: "image/png" }, "image")).toEqual({
      ok: true,
      extension: "png",
      contentType: "image/png",
    });
  });

  it("accepts text formats the browser didn't recognise", () => {
    for (const name of ["notes.md", "config.yaml", "app.toml", "settings.ini"]) {
      expect(validateUpload({ name, size: 10, type: "" }, "file").ok).toBe(true);
      expect(validateUpload({ name, size: 10, type: "application/octet-stream" }, "file").ok).toBe(true);
    }
  });

  it("accepts both YAML MIME types", () => {
    expect(validateUpload({ name: "a.yml", size: 10, type: "text/yaml" }, "file").ok).toBe(true);
    expect(validateUpload({ name: "a.yml", size: 10, type: "application/x-yaml" }, "file").ok).toBe(true);
  });

  it("enforces 5 MB for images and 10 MB for files", () => {
    expect(validateUpload({ name: "a.png", size: 5 * MB, type: "image/png" }, "image").ok).toBe(true);
    expect(validateUpload({ name: "a.png", size: 5 * MB + 1, type: "image/png" }, "image")).toEqual({
      ok: false,
      error: "Image must be at most 5.0 MB.",
    });
    expect(validateUpload({ name: "a.pdf", size: 10 * MB, type: "application/pdf" }, "file").ok).toBe(true);
    expect(validateUpload({ name: "a.pdf", size: 10 * MB + 1, type: "application/pdf" }, "file").ok).toBe(false);
  });

  it("rejects empty files", () => {
    expect(validateUpload({ name: "a.txt", size: 0, type: "text/plain" }, "file")).toEqual({
      ok: false,
      error: "File is empty.",
    });
  });

  it("rejects extensions outside the kind's list", () => {
    expect(validateUpload({ name: "script.exe", size: 10, type: "" }, "file").ok).toBe(false);
    expect(validateUpload({ name: "doc.pdf", size: 10, type: "application/pdf" }, "image").ok).toBe(false);
    expect(validateUpload({ name: "noextension", size: 10, type: "text/plain" }, "file").ok).toBe(false);
  });

  it("rejects a MIME type that contradicts an allowed extension", () => {
    expect(validateUpload({ name: "photo.png", size: 10, type: "text/html" }, "image")).toEqual({
      ok: false,
      error: "Image type not allowed.",
    });
  });
});

describe("matchesFileSignature", () => {
  const bytes = (...values: number[]) => new Uint8Array(values);

  it("checks the leading bytes of binary formats", () => {
    expect(matchesFileSignature("png", bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe(true);
    expect(matchesFileSignature("jpg", bytes(0xff, 0xd8, 0xff, 0xe0))).toBe(true);
    expect(matchesFileSignature("pdf", bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31))).toBe(true);
    expect(matchesFileSignature("gif", bytes(0x47, 0x49, 0x46, 0x38, 0x39, 0x61))).toBe(true);
  });

  it("requires WEBP after the RIFF header", () => {
    const riff = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0];
    expect(matchesFileSignature("webp", bytes(...riff, 0x57, 0x45, 0x42, 0x50))).toBe(true);
    expect(matchesFileSignature("webp", bytes(...riff, 0x57, 0x41, 0x56, 0x45))).toBe(false);
  });

  it("rejects a binary file whose content doesn't match", () => {
    expect(matchesFileSignature("png", bytes(0x4d, 0x5a, 0x90, 0x00))).toBe(false);
    expect(matchesFileSignature("pdf", bytes(0x3c, 0x68, 0x74, 0x6d))).toBe(false);
  });

  it("doesn't check text formats", () => {
    expect(matchesFileSignature("md", bytes(0x23, 0x20))).toBe(true);
    expect(matchesFileSignature("svg", bytes(0x3c, 0x73, 0x76, 0x67))).toBe(true);
  });
});

describe("sanitizeFileName", () => {
  it("drops folders and control characters", () => {
    expect(sanitizeFileName("C:\\Users\\me\\report.pdf")).toBe("report.pdf");
    expect(sanitizeFileName("../../etc/passwd.txt")).toBe("passwd.txt");
    expect(sanitizeFileName("bad\u0000name\n.txt")).toBe("badname.txt");
  });

  it("shortens long names but keeps the extension", () => {
    const name = sanitizeFileName(`${"a".repeat(300)}.json`);
    expect(name).toHaveLength(200);
    expect(name.endsWith(".json")).toBe(true);
  });

  it("falls back to 'file' when nothing is left", () => {
    expect(sanitizeFileName("   ")).toBe("file");
  });
});

describe("buildContentDisposition", () => {
  it("adds an ASCII fallback and the UTF-8 name", () => {
    expect(buildContentDisposition("attachment", "résumé.pdf")).toBe(
      `attachment; filename="r_sum_.pdf"; filename*=UTF-8''r%C3%A9sum%C3%A9.pdf`,
    );
  });

  it("can't be broken out of with quotes", () => {
    const header = buildContentDisposition("inline", 'a"; filename="evil.html');
    expect(header.startsWith('inline; filename="a_; filename=_evil.html"; ')).toBe(true);
  });
});

describe("upload keys", () => {
  it("builds keys under the user's prefix and recognises only their own", () => {
    const key = buildUploadKey("user-1", "3f0c-uuid", "pdf");
    expect(key).toBe("uploads/user-1/3f0c-uuid.pdf");
    expect(isUserUploadKey("user-1", key)).toBe(true);
    expect(isUserUploadKey("user-2", key)).toBe(false);
  });

  it("rejects path tricks under the prefix", () => {
    expect(isUserUploadKey("user-1", "uploads/user-1/../user-2/abc.pdf")).toBe(false);
    expect(isUserUploadKey("user-1", "uploads/user-1/nested/abc.pdf")).toBe(false);
    expect(isUserUploadKey("user-1", "uploads/user-1/")).toBe(false);
  });
});

describe("file name helpers", () => {
  it("reads the lowercase extension", () => {
    expect(getFileExtension("Archive.TAR.GZ")).toBe("gz");
    expect(getFileExtension(".env")).toBe("");
    expect(getFileExtension("README")).toBe("");
  });

  it("serves known extensions with their type and the rest as octet-stream", () => {
    expect(getContentTypeForFileName("uploads/u/a.svg")).toBe("image/svg+xml");
    expect(getContentTypeForFileName("uploads/u/a.ini")).toBe("text/plain");
    expect(getContentTypeForFileName("uploads/u/a.exe")).toBe("application/octet-stream");
  });
});
