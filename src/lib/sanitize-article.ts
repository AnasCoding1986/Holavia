import sanitizeHtml from "sanitize-html";

import { isMediaSrc, isMediaSrcset } from "@/lib/media";

/**
 * Server-side sanitizer for article bodies. The allowlist matches the
 * editor's capabilities exactly; anything else (scripts, styles, event
 * handlers, javascript: links) is discarded. An img whose src is not a
 * /media/ path is removed; srcset entries outside /media/ are dropped.
 */
export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "h2",
      "h3",
      "strong",
      "em",
      "ul",
      "ol",
      "li",
      "a",
      "blockquote",
      "br",
      "figure",
      "figcaption",
      "img",
    ],
    allowedAttributes: {
      a: ["href", "rel", "target"],
      img: ["src", "srcset", "sizes", "alt", "width", "height", "loading", "decoding"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: [] },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    exclusiveFilter: (frame) => {
      if (frame.tag !== "img") return false;
      const src = frame.attribs["src"] ?? "";
      const srcset = frame.attribs["srcset"];
      return !isMediaSrc(src) || (srcset !== undefined && !isMediaSrcset(srcset));
    },
  });
}

/** Plain text of an article body, for search, excerpts and reading time. */
export function articleTextFromHtml(html: string): string {
  // Block boundaries become spaces so words never glue together.
  const spaced = html.replace(/<\/(p|h2|h3|li|blockquote|ul|ol|figcaption)>/gi, " ");
  return sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}
