/** An item as the command palette searches and shows it. */
export interface SearchItem {
  id: string;
  title: string;
  typeName: string;
  /** Start of the text content, or the URL or file name */
  preview: string | null;
}

/** A collection as the command palette searches and shows it. */
export interface SearchCollection {
  id: string;
  name: string;
  itemCount: number;
}

/** Everything the command palette searches, loaded once and filtered in the browser. */
export interface SearchData {
  items: SearchItem[];
  collections: SearchCollection[];
}
