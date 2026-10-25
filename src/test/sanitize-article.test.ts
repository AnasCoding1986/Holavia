import { describe, expect, it } from "vitest";

import { articleTextFromHtml, sanitizeArticleHtml } from "@/lib/sanitize-article";

describe("sanitizeArticleHtml", () => {
  it("strips script and style tags with their content", () => {
    const out = sanitizeArticleHtml(
      "<p>Hello</p><script>alert(1)</script><style>p{color:red}</style>",
    );
    expect(out).toBe("<p>Hello</p>");
  });

  it("strips event handler attributes", () => {
    expect(sanitizeArticleHtml('<p onclick="alert(1)">Hi</p>')).toBe("<p>Hi</p>");
    expect(sanitizeArticleHtml('<a href="https://a.co" onmouseover="x()">l</a>')).toBe(
      '<a href="https://a.co">l</a>',
    );
  });

  it("drops javascript: links but keeps https, http and mailto", () => {
    expect(sanitizeArticleHtml('<a href="javascript:alert(1)">x</a>')).toBe("<a>x</a>");
    expect(sanitizeArticleHtml('<a href="https://example.com">x</a>')).toBe(
      '<a href="https://example.com">x</a>',
    );
    expect(sanitizeArticleHtml('<a href="mailto:a@b.co">x</a>')).toBe(
      '<a href="mailto:a@b.co">x</a>',
    );
  });

  it("keeps every allowlisted tag untouched", () => {
    const html =
      "<h2>Title</h2><h3>Sub</h3><p><strong>b</strong> <em>i</em></p>" +
      "<ul><li>one</li></ul><ol><li>two</li></ol><blockquote>q</blockquote><p>a<br />b</p>";
    expect(sanitizeArticleHtml(html)).toBe(html);
  });

  it("removes tags outside the allowlist but keeps their text", () => {
    expect(sanitizeArticleHtml("<h1>Big</h1><div><span>text</span></div>")).toBe("Bigtext");
  });
});

describe("articleTextFromHtml", () => {
  it("returns plain text with collapsed whitespace", () => {
    expect(articleTextFromHtml("<h2>Hi</h2><p>there  <strong>you</strong></p>")).toBe(
      "Hi there you",
    );
  });
});
