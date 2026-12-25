/** "1 item", "3 items": the count with the word, plural unless the count is exactly 1. */
export function pluralize(count: number, word: string, plural = `${word}s`): string {
  return `${count} ${count === 1 ? word : plural}`;
}
