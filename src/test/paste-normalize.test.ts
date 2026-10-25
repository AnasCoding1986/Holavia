import { describe, expect, it } from "vitest";

import { normalizePastedHtml } from "@/lib/paste-normalize";

describe("normalizePastedHtml", () => {
  it("unwraps the Google Docs wrapper so the paste is not all bold", () => {
    const out = normalizePastedHtml(
      '<b style="font-weight:normal" id="docs-internal-guid-abc123">' +
        "<p>Plain text</p>" +
        '<p><span style="font-weight:700">Real bold</span></p>' +
        "</b>",
    );
    expect(out).toContain("<p>Plain text</p>");
    expect(out).not.toMatch(/docs-internal-guid/);
    expect(out).not.toMatch(/<b[\s>]/);
    expect(out).toContain("<strong>Real bold</strong>");
  });

  it("maps h1 to h2 and h4–h6 to h3", () => {
    const out = normalizePastedHtml("<h1>Top</h1><h4>Mid</h4><h6>Deep</h6>");
    expect(out).toContain("<h2>Top</h2>");
    expect(out).toContain("<h3>Mid</h3>");
    expect(out).toContain("<h3>Deep</h3>");
  });

  it("keeps real bold and italic spans as strong and em", () => {
    const out = normalizePastedHtml(
      '<p><span style="font-weight:600">firm</span> and <span style="font-style:italic">soft</span></p>',
    );
    expect(out).toContain("<strong>firm</strong>");
    expect(out).toContain("<em>soft</em>");
  });

  it("keeps a plain <b> as bold", () => {
    const out = normalizePastedHtml("<p><b>still bold</b></p>");
    expect(out).toContain("<b>still bold</b>");
  });

  it("strips classes, ids and styles but keeps link hrefs", () => {
    const out = normalizePastedHtml(
      '<p class="c1" id="x" style="color:red">Hi <a href="https://a.co" class="l">link</a></p>',
    );
    expect(out).toBe('<p>Hi <a href="https://a.co">link</a></p>');
  });

  it("converts non-breaking spaces and drops empty spacer paragraphs", () => {
    const out = normalizePastedHtml("<p>one two</p><p> </p>");
    expect(out).toContain("one two");
    expect((out.match(/<p>/g) ?? []).length).toBe(1);
  });

  it("keeps lists and links from web pages", () => {
    const out = normalizePastedHtml(
      '<ul style="margin:0"><li>one</li><li>two</li></ul><p><a href="https://a.co">a</a></p>',
    );
    expect(out).toContain("<ul><li>one</li><li>two</li></ul>");
    expect(out).toContain('<a href="https://a.co">a</a>');
  });
});
