/** Full item shown in the item drawer, as returned by `GET /api/items/[id]` (dates as ISO strings). */
export interface ItemDetail {
  id: string;
  title: string;
  description: string | null;
  contentType: "TEXT" | "FILE" | "URL";
  content: string | null;
  url: string | null;
  fileName: string | null;
  fileSize: number | null;
  language: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
  typeName: string;
  tags: string[];
  collections: { id: string; name: string }[];
}
