/** Word count and reading time at ~200 words per minute, minimum 1. */
export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function readingTimeMinutes(text: string): number {
  return Math.max(1, Math.ceil(countWords(text) / 200));
}
