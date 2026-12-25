/** "exact": only the link's own page. "prefix": the page and anything below it (e.g. `/items/snippets?page=2`). */
export type NavMatch = "exact" | "prefix";

/** Whether a nav link to `href` is the current page, ignoring query strings, hashes and a trailing slash. */
export function isNavLinkActive(pathname: string | null, href: string, match: NavMatch = "exact"): boolean {
  if (!pathname) return false;
  const clean = (path: string) => path.split(/[?#]/)[0].replace(/(.)\/+$/, "$1");
  const current = clean(pathname);
  const target = clean(href);
  if (current === target) return true;
  return match === "prefix" && current.startsWith(`${target}/`);
}
