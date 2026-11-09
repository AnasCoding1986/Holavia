import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { leafVariant, titleMatches } from "@/lib/discovery";

describe("public discovery rules", () => {
  it("chooses four deterministic leaf variants from slugs", () => {
    expect(["a", "b", "c", "d"].map(leafVariant)).toEqual([1, 2, 3, 0]);
    expect(leafVariant("a")).toBe(leafVariant("a"));
  });
  it("matches title word prefixes case-insensitively, not query operators", () => {
    const parts = titleMatches("Mind, mindful BODY or soul", "mind OR body");
    expect(parts.filter((part) => part.matched).map((part) => part.text)).toEqual([
      "Mind",
      "mindful",
      "BODY",
    ]);
    expect(parts.map((part) => part.text).join("")).toBe("Mind, mindful BODY or soul");
  });
  it("highlights Sleeping for sleep without matching asleep", () => {
    expect(
      titleMatches("Sleeping well, not asleep", "sleep")
        .filter((p) => p.matched)
        .map((p) => p.text),
    ).toEqual(["Sleeping"]);
  });
  it("renders hostile title and query text safely without HTML insertion", () => {
    const title = '<script>alert("x")</script> Body';
    const parts = titleMatches(title, "<script> body .*");
    const html = renderToStaticMarkup(
      <h2>
        {parts.map((part, i) => (part.matched ? <mark key={i}>{part.text}</mark> : part.text))}
      </h2>,
    );
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;");
    expect(html).toContain("<mark>Body</mark>");
  });
});
