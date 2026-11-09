import { slugify } from "@/lib/slug";

export type TocItem = { id: string; text: string };

const SOURCES = /^(sources|references)$/i;

function decode(text: string) {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Runs on ALREADY-SANITIZED article HTML at render time (stored content is
 * never changed). Adds stable, unique slug ids to h2/h3, marks a "Sources" or
 * "References" h2 with data-sources, and returns the h2 table of contents.
 */
export function addHeadingIds(html: string): { html: string; toc: TocItem[] } {
  const used = new Set<string>();
  const toc: TocItem[] = [];
  const out = html.replace(/<(h2|h3)>([\s\S]*?)<\/\1>/g, (_m, tag: string, inner: string) => {
    const text = decode(inner);
    const base = `h-${slugify(text)}`;
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    const sources = tag === "h2" && SOURCES.test(text);
    if (tag === "h2") toc.push({ id, text });
    return `<${tag} id="${id}"${sources ? " data-sources" : ""}>${inner}</${tag}>`;
  });
  return { html: out, toc: toc.length >= 3 ? toc : [] };
}
