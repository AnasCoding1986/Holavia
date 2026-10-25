/**
 * Article slugs: lowercase a-z0-9 with single dashes. Accents are folded
 * (NFD + strip combining marks), emoji and symbols drop out, and an empty
 * result falls back to "article".
 */
export function slugify(title: string): string {
  const slug = title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
  return slug || "article";
}

/** Six random lowercase alphanumeric characters, for new draft slugs. */
export function randomSlugSuffix(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const values = new Uint32Array(6);
  crypto.getRandomValues(values);
  let out = "";
  for (const n of values) out += chars[n % chars.length];
  return out;
}

/**
 * Pick the first free slug: the base itself, or base-2, base-3, …
 * `taken` is every conflicting slug already in the database.
 */
export function uniqueSlug(base: string, taken: string[]): string {
  if (!taken.includes(base)) return base;
  let i = 2;
  while (taken.includes(`${base}-${i}`)) i += 1;
  return `${base}-${i}`;
}
