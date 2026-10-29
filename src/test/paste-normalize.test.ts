import { describe, expect, it } from "vitest";

import { normalizePastedHtml, suggestExcerpt } from "@/lib/paste-normalize";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { closeHistory } from "@tiptap/pm/history";

describe("normalizePastedHtml", () => {
  it("removes Docs standalone breaks and break-only paragraphs before TipTap parses them", () => {
    const html = normalizePastedHtml(
      '<b id="docs-internal-guid-spacers"><p>First</p><br><br>' +
        "<p><br><br></p><p>&nbsp;<br></p><p>Second</p><br></b>",
    );
    const editor = new Editor({ extensions: [StarterKit], content: html });
    expect(editor.getJSON().content).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "First" }] },
      { type: "paragraph", content: [{ type: "text", text: "Second" }] },
    ]);
    editor.destroy();
  });
  it("converts a Google Docs HTML clipboard fixture, including styled blocks", () => {
    const out = normalizePastedHtml(
      '<b id="docs-internal-guid-123" style="font-weight:normal">' +
        '<h2 dir="ltr"><span style="font-weight:700"># Title</span></h2>' +
        '<p dir="ltr"><span style="font-weight:700">## 1. Section</span></p>' +
        '<p dir="ltr"><span style="font-weight:400">- item</span></p>' +
        '<p dir="ltr"><span style="font-weight:700">- [ ] task</span></p>' +
        '<p dir="ltr"><span style="font-style:italic">☐ task</span></p>' +
        '<p dir="ltr"><span style="font-weight:700">**bold**</span></p></b>',
    );
    const doc = new DOMParser().parseFromString(out, "text/html");
    expect(doc.querySelectorAll("h2")).toHaveLength(2);
    expect(doc.querySelector("h2")?.textContent).toBe("Title");
    expect(doc.querySelectorAll("ul li")).toHaveLength(3);
    expect(doc.querySelector("ul li strong")?.textContent).toBe("task");
    expect(doc.querySelector("p strong")?.textContent).toBe("bold");
    expect(out).not.toMatch(/#|- \[ \]|☐|\*\*/);
  });

  it("removes all supported task markers and converts headings with split marks", () => {
    const out = normalizePastedHtml(
      "<h3><strong>##</strong> Title</h3><p>☑ Done</p><p>✓ Done</p><p>1) First</p>",
    );
    const doc = new DOMParser().parseFromString(out, "text/html");
    expect(doc.querySelector("h2")?.textContent).toBe("Title");
    expect(out).toContain("<ul><li>Done</li><li>Done</li></ul>");
    expect(out).toContain("<ol><li>First</li></ol>");
    expect(out).not.toMatch(/##|☑|✓|1\)/);
  });

  it("cleans an existing TipTap document as one isolated undoable change", () => {
    const editor = new Editor({ extensions: [StarterKit], content: "<p># Title</p><p>- item</p>" });
    editor.commands.insertContentAt(editor.state.doc.content.size, "<p>Keep me</p>");
    const before = editor.getHTML();
    editor.view.dispatch(closeHistory(editor.state.tr));
    editor.chain().setContent(normalizePastedHtml(before)).run();
    editor.view.dispatch(closeHistory(editor.state.tr));
    expect(editor.getHTML()).toContain("<h2>Title</h2>");
    expect(editor.getHTML()).toContain("<ul><li><p>item</p></li></ul>");
    expect(editor.commands.undo()).toBe(true);
    expect(editor.getHTML()).toBe(before);
    expect(editor.commands.redo()).toBe(true);
    expect(editor.getHTML()).toContain("<h2>Title</h2>");
    editor.destroy();
  });

  it("suggests only the first normal paragraph, excluding headings and lists", () => {
    const text = (value: string) => [{ type: "text", text: value }];
    expect(
      suggestExcerpt({
        content: [
          { type: "heading", content: text("# Title") },
          {
            type: "bulletList",
            content: [
              { type: "listItem", content: [{ type: "paragraph", content: text("List") }] },
            ],
          },
          { type: "paragraph", content: text("## 1. Section") },
          { type: "paragraph", content: text("- [ ] task") },
          { type: "paragraph", content: text("A **gentle** [routine](https://example.com).") },
          { type: "paragraph", content: text("Later paragraph") },
        ],
      }),
    ).toBe("A gentle routine.");
    expect(suggestExcerpt({ content: [{ type: "heading", content: text("Title") }] })).toBeNull();
  });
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

  it("converts ChatGPT-style plain paragraphs to semantic formatting", () => {
    const out = normalizePastedHtml(
      "<p># Food</p><p>## Sleep</p><p>### Mind</p><p>#### Movement</p>" +
        "<p>- **Fresh food**</p><p>* __Rest__</p><p>• Walk</p>" +
        "<p>- [ ] Unchecked</p><p>[ ] Another</p><p>- [x] Done</p>" +
        "<p>1. First</p><p>2) Second</p><p>&gt; Pause</p>" +
        "<p>*Gentle* and _steady_: [read](https://example.com/health)</p>",
    );
    expect(out).toBe(
      "<h2>Food</h2><h2>Sleep</h2><h3>Mind</h3><h3>Movement</h3>" +
        "<ul><li><strong>Fresh food</strong></li><li><strong>Rest</strong></li>" +
        "<li>Walk</li><li>Unchecked</li><li>Another</li><li>Done</li></ul>" +
        "<ol><li>First</li><li>Second</li></ol><blockquote><p>Pause</p></blockquote>" +
        '<p><em>Gentle</em> and <em>steady</em>: <a href="https://example.com/health">read</a></p>',
    );
  });

  it("removes all empty and whitespace-only spacer paragraphs", () => {
    expect(
      normalizePastedHtml(
        "<p>First</p><p></p><p><br></p><p>&nbsp;</p>" +
          "<p> \t\n </p><p><span>&nbsp;<br></span></p><p>Second</p>",
      ),
    ).toBe("<p>First</p><p>Second</p>");
  });

  it("groups consecutive list lines separated by br or empty paragraphs", () => {
    expect(normalizePastedHtml("<p>- One<br>- Two</p><p><br></p><p>- Three</p>")).toBe(
      "<ul><li>One</li><li>Two</li><li>Three</li></ul>",
    );
    expect(normalizePastedHtml("<p>- One</p><p>Between</p><p>- Two</p>")).toBe(
      "<ul><li>One</li></ul><p>Between</p><ul><li>Two</li></ul>",
    );
  });

  it("leaves underscores inside words and URLs untouched", () => {
    expect(normalizePastedHtml("<p>some_word_here https://example.com/_path_ _italic_</p>")).toBe(
      "<p>some_word_here https://example.com/_path_ <em>italic</em></p>",
    );
  });

  it("converts only allowed inline link protocols and never treats text as HTML", () => {
    const out = normalizePastedHtml(
      "<p>[web](http://example.com) [email](mailto:hello@example.com) " +
        "[bad](javascript:alert) &lt;img src=x&gt;</p>",
    );
    expect(out).toContain('<a href="http://example.com">web</a>');
    expect(out).toContain('<a href="mailto:hello@example.com">email</a>');
    expect(out).toContain("[bad](javascript:alert) &lt;img src=x&gt;");
    expect(out).not.toContain("<img");
  });

  it("preserves real Google Docs headings, lists and emphasis", () => {
    expect(
      normalizePastedHtml(
        "<h2>Title</h2><ul><li>Item</li></ul>" +
          '<p><span style="font-weight:700">Bold</span> and <em>italic</em></p>',
      ),
    ).toBe("<h2>Title</h2><ul><li>Item</li></ul><p><strong>Bold</strong> and <em>italic</em></p>");
  });
});
