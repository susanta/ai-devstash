import { defaultFilter } from "cmdk";

/** Matches in the title or name rank 0.5–1, above matches found only in the type or preview (0.1–0.4). */
const TITLE_MATCH_BASE = 0.5;
const SECONDARY_MATCH_BASE = 0.1;
const SECONDARY_TITLE_TERM_BONUS = 0.3;

function toSearchTerms(search: string): string[] {
  return search.toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * cmdk filter for the command palette. Every word typed must appear (case-insensitive, anywhere
 * in a word) in the title, type or preview, so letters scattered across a long preview don't
 * count as a match. Item values are unique ids and are never matched. The first keyword is the
 * title or name: results with every word in it rank first, closer matches (exact, prefix) higher;
 * results found through the type or preview rank below, higher the more words the title has.
 * Returns 0 to hide a result.
 */
export function searchFilter(_value: string, search: string, keywords: string[] = []): number {
  const terms = toSearchTerms(search);
  if (terms.length === 0) return 1;

  const [primary = "", ...secondary] = keywords;
  const title = primary.toLowerCase();
  const text = [title, ...secondary].join(" ").toLowerCase();
  if (!terms.every((term) => text.includes(term))) return 0;

  const titleTerms = terms.filter((term) => title.includes(term)).length;
  if (titleTerms === terms.length) {
    return TITLE_MATCH_BASE + (1 - TITLE_MATCH_BASE) * defaultFilter(primary, search);
  }
  return SECONDARY_MATCH_BASE + SECONDARY_TITLE_TERM_BONUS * (titleTerms / terms.length);
}

/** Whether a `navigator` platform string names an Apple device, which shows ⌘ instead of Ctrl. */
export function isApplePlatform(platform: string | undefined): boolean {
  return /mac|iphone|ipad|ipod/i.test(platform ?? "");
}
