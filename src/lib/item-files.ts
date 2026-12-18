import { getFileExtension } from "@/lib/uploads";

/** URL of an item's uploaded file. `inline` asks the proxy to serve images for display instead of as a download. */
export function getItemDownloadUrl(itemId: string, inline = false): string {
  const url = `/api/items/${encodeURIComponent(itemId)}/download`;
  return inline ? `${url}?inline=1` : url;
}

export type FileIconKind = "text" | "json" | "code" | "config" | "spreadsheet" | "file";

const FILE_ICON_KINDS: Readonly<Record<string, FileIconKind>> = {
  pdf: "text",
  txt: "text",
  md: "text",
  json: "json",
  xml: "code",
  yaml: "code",
  yml: "code",
  toml: "config",
  ini: "config",
  csv: "spreadsheet",
};

/** Which icon to show for a file, chosen by its extension; "file" for anything unknown. */
export function getFileIconKind(fileName: string | null): FileIconKind {
  if (!fileName) return "file";
  return FILE_ICON_KINDS[getFileExtension(fileName)] ?? "file";
}
