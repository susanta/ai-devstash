import {
  Code,
  File,
  Image,
  Link,
  Sparkles,
  StickyNote,
  Terminal,
  type LucideIcon,
} from "lucide-react";

export const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  snippet: Code,
  prompt: Sparkles,
  command: Terminal,
  note: StickyNote,
  file: File,
  image: Image,
  link: Link,
};

export const ITEM_TYPE_TEXT_COLORS: Record<string, string> = {
  snippet: "text-snippet",
  prompt: "text-prompt",
  command: "text-command",
  note: "text-note",
  file: "text-file",
  image: "text-image",
  link: "text-link",
};

export const ITEM_TYPE_BG_COLORS: Record<string, string> = {
  snippet: "bg-snippet/10",
  prompt: "bg-prompt/10",
  command: "bg-command/10",
  note: "bg-note/10",
  file: "bg-file/10",
  image: "bg-image/10",
  link: "bg-link/10",
};

export const ITEM_TYPE_RING_COLORS: Record<string, string> = {
  snippet: "ring-snippet/30 hover:ring-snippet/60",
  prompt: "ring-prompt/30 hover:ring-prompt/60",
  command: "ring-command/30 hover:ring-command/60",
  note: "ring-note/30 hover:ring-note/60",
  file: "ring-file/30 hover:ring-file/60",
  image: "ring-image/30 hover:ring-image/60",
  link: "ring-link/30 hover:ring-link/60",
};

export const ITEM_TYPE_DOT_COLORS: Record<string, string> = {
  snippet: "bg-snippet",
  prompt: "bg-prompt",
  command: "bg-command",
  note: "bg-note",
  file: "bg-file",
  image: "bg-image",
  link: "bg-link",
};

export const ITEM_TYPE_BORDER_COLORS: Record<string, string> = {
  snippet: "border-l-snippet",
  prompt: "border-l-prompt",
  command: "border-l-command",
  note: "border-l-note",
  file: "border-l-file",
  image: "border-l-image",
  link: "border-l-link",
};

/** Item types that require a Pro subscription */
export const PRO_ITEM_TYPES: ReadonlySet<string> = new Set(["file", "image"]);

/** File and image items (uploads) are Pro-only. */
export function isProItemType(typeName: string): boolean {
  return PRO_ITEM_TYPES.has(typeName);
}

/** System types that can be created from the New item dialog (file and image via upload). */
export const CREATABLE_ITEM_TYPES = ["snippet", "prompt", "command", "note", "link", "file", "image"] as const;
export type CreatableItemType = (typeof CREATABLE_ITEM_TYPES)[number];

/** Whether items of this type can be created from the New item dialog. */
export function isCreatableItemType(typeName: string): typeName is CreatableItemType {
  return (CREATABLE_ITEM_TYPES as readonly string[]).includes(typeName);
}

/** Types whose text content can be edited. */
const CONTENT_TYPES: ReadonlySet<string> = new Set(["snippet", "prompt", "command", "note"]);
/** Types that record a programming language. */
const LANGUAGE_TYPES: ReadonlySet<string> = new Set(["snippet", "command"]);
/** Types that store a URL. */
const URL_TYPES: ReadonlySet<string> = new Set(["link"]);
/** Types whose item is an uploaded file stored in R2. */
const FILE_TYPES: ReadonlySet<string> = new Set(["file", "image"]);

export interface ItemTypeFields {
  content: boolean;
  language: boolean;
  url: boolean;
  /** An uploaded file (set when the item is created, not edited afterwards). */
  file: boolean;
}

/** Which type-specific fields an item of this type shows in the edit form and accepts on save. */
export function getItemTypeFields(typeName: string): ItemTypeFields {
  return {
    content: CONTENT_TYPES.has(typeName),
    language: LANGUAGE_TYPES.has(typeName),
    url: URL_TYPES.has(typeName),
    file: FILE_TYPES.has(typeName),
  };
}

const SYSTEM_TYPE_ORDER = Object.keys(ITEM_TYPE_ICONS);

/** Display position of a system type; unknown (custom) types sort last. */
export function getSystemTypeOrder(typeName: string): number {
  const index = SYSTEM_TYPE_ORDER.indexOf(typeName);
  return index === -1 ? SYSTEM_TYPE_ORDER.length : index;
}

export function getItemTypeHref(typeName: string): string {
  return `/items/${typeName}s`;
}

/** Reverses `getItemTypeHref`: "snippets" → "snippet". Null when the slug can't be a type. */
export function getItemTypeNameFromSlug(slug: string): string | null {
  return slug.length > 1 && slug.endsWith("s") ? slug.slice(0, -1) : null;
}

export function getItemTypeLabel(typeName: string): string {
  return `${typeName.charAt(0).toUpperCase()}${typeName.slice(1)}s`;
}
