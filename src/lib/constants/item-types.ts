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

export function getItemTypeHref(typeName: string): string {
  return `/items/${typeName}s`;
}

export function getItemTypeLabel(typeName: string): string {
  return `${typeName.charAt(0).toUpperCase()}${typeName.slice(1)}s`;
}
