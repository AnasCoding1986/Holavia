import sanitizeHtml from "sanitize-html";

/**
 * Server-side sanitizer for article bodies. The allowlist matches the
 * editor's capabilities exactly; anything else (scripts, styles, event
 * handlers, javascript: links) is discarded. The browser never decides
 * what reaches the database.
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
    ],
    allowedAttributes: {
      a: ["href", "rel", "target"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    disallowedTagsMode: "discard",
  });
}

/** Plain text of an article body, for search, excerpts and reading time. */
export function articleTextFromHtml(html: string): string {
  // Block boundaries become spaces so words never glue together.
  const spaced = html.replace(/<\/(p|h2|h3|li|blockquote|ul|ol)>/gi, " ");
  return sanitizeHtml(spaced, { allowedTags: [], allowedAttributes: {} })
    .replace(/\s+/g, " ")
    .trim();
}
