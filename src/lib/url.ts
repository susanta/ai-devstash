/** True only for absolute http(s) URLs, so a stored `javascript:` or `data:` URL never becomes a link. */
export function isSafeHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}
