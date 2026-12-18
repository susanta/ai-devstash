/** URL of an item's uploaded file. `inline` asks the proxy to serve images for display instead of as a download. */
export function getItemDownloadUrl(itemId: string, inline = false): string {
  const url = `/api/items/${encodeURIComponent(itemId)}/download`;
  return inline ? `${url}?inline=1` : url;
}
