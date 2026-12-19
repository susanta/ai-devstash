/** Rows to skip and take for one page, passed straight to Prisma. */
export interface PageRange {
  skip: number;
  take: number;
}

/** One page of rows plus how many there are in all. */
export interface Paginated<T> {
  rows: T[];
  totalCount: number;
}

/** A page number to link to, or a gap between page numbers. */
export type PageListEntry = number | "ellipsis";

/** Page links shown on each side of the current page before a gap. */
const SIBLING_PAGES = 1;

/**
 * The 1-based page from a `?page=` search param. Anything missing, non-numeric, fractional
 * or below 1 falls back to page 1; a repeated param uses its first value.
 */
export function parsePageParam(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d+$/.test(raw)) return 1;
  const page = Number(raw);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

/** How many pages `totalCount` rows fill; an empty list still has one page. */
export function getTotalPages(totalCount: number, perPage: number): number {
  return Math.max(1, Math.ceil(totalCount / perPage));
}

export function getPageRange(page: number, perPage: number): PageRange {
  return { skip: (page - 1) * perPage, take: perPage };
}

/** The list's URL for a page; page 1 has no `?page=`, so it matches the plain list URL. */
export function getPageHref(pathname: string, page: number): string {
  return page <= 1 ? pathname : `${pathname}?page=${page}`;
}

/**
 * Page numbers to show: always the first and last page, the current page with
 * SIBLING_PAGES on each side, and "ellipsis" for any gap of two or more pages
 * (a gap of one page shows that page instead). For example, page 6 of 12:
 * [1, "ellipsis", 5, 6, 7, "ellipsis", 12].
 */
export function getPageList(currentPage: number, totalPages: number): PageListEntry[] {
  const first = Math.max(2, currentPage - SIBLING_PAGES);
  const last = Math.min(totalPages - 1, currentPage + SIBLING_PAGES);
  const pages: PageListEntry[] = [1];

  if (first === 3) pages.push(2);
  else if (first > 3) pages.push("ellipsis");

  for (let page = first; page <= last; page++) pages.push(page);

  if (last === totalPages - 2) pages.push(totalPages - 1);
  else if (last < totalPages - 2) pages.push("ellipsis");

  if (totalPages > 1) pages.push(totalPages);
  return pages;
}
