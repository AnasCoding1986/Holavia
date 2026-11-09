import { describe, expect, it } from "vitest";
import { addHeadingIds } from "@/lib/article-toc";

describe("addHeadingIds", () => {
  it("adds unique stable ids and builds a toc only for 3+ h2s", () => {
    const { html, toc } = addHeadingIds("<h2>Sleep</h2><p>x</p><h2>Sleep</h2><h3>Tea &amp; rest</h3><h2>Sources</h2><ol><li>a</li></ol>");
    expect(html).toContain('<h2 id="h-sleep">Sleep</h2>');
    expect(html).toContain('<h2 id="h-sleep-2">Sleep</h2>');
    expect(html).toContain('<h3 id="h-tea-rest">');
    expect(html).toContain('<h2 id="h-sources" data-sources>');
    expect(toc.map((t) => t.id)).toEqual(["h-sleep", "h-sleep-2", "h-sources"]);
  });
  it("returns no toc for fewer than 3 h2s", () => {
    expect(addHeadingIds("<h2>A</h2><h2>B</h2>").toc).toEqual([]);
  });
  it("marks References case-insensitively, decodes labels", () => {
    const r = addHeadingIds("<h2>references</h2><h2>Mind &amp; body</h2><h2>C</h2>");
    expect(r.html).toContain("data-sources");
    expect(r.toc[1]?.text).toBe("Mind & body");
  });
});
