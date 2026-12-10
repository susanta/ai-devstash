/** "Susanta Paul" → "SP", "Susanta" → "S". Falls back to the email's first letter, then "?". */
export function getInitials(name?: string | null, email?: string | null): string {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];

  if (parts.length > 0) {
    const first = parts[0][0];
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return `${first}${last}`.toUpperCase();
  }

  return email?.trim()[0]?.toUpperCase() ?? "?";
}
