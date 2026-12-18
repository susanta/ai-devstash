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

/** Text inputs of the item create and edit forms (tags as typed, comma separated). */
export interface ItemFormValues {
  title: string;
  description: string;
  content: string;
  language: string;
  url: string;
  tags: string;
}

/** Field errors the create and edit forms show, by input name. */
export type ItemFormFieldErrors = Partial<Record<keyof ItemFormValues, string[]>>;

/** A file stored in R2 by `POST /api/upload`, before an item points at it. */
export interface UploadedFile {
  /** R2 object key, always under the uploader's `uploads/<userId>/` prefix. */
  key: string;
  fileName: string;
  fileSize: number;
}
