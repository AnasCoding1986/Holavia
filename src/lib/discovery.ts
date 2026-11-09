/** Stable cover identity without random client-only state. */
export function leafVariant(slug: string) {
  let hash = 0;
  for (const character of slug) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash % 4;
}

/** Plain-text segments: callers render React text, never HTML from a query. */
export function titleMatches(title: string, query: string) {
  const terms = new Set(query.toLocaleLowerCase("en").match(/[\p{L}\p{N}]+/gu) ?? []);
  terms.delete("or");
  return title
    .split(/([\p{L}\p{N}]+)/gu)
    .filter(Boolean)
    .map((text) => ({
      text,
      matched:
        /^[\p{L}\p{N}]+$/u.test(text) &&
        [...terms].some((term) => text.toLocaleLowerCase("en").startsWith(term)),
    }));
}
