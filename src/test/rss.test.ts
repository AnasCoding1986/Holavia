import { describe, it, expect } from "vitest";
import { rssXml } from "@/lib/rss";
import { blogPostingLd, organizationLd } from "@/lib/public-seo";
import type { PublicArticle } from "@/lib/public-types";

describe("public feed and sharing", () => {
  it("does not serialize drafts and uses absolute published links", () => {
    const xml = rssXml("https://holavia.example", "Holavia", [
      {
        slug: "public",
        title: "Public & calm",
        excerpt: "<safe>",
        published_at: "2026-11-01T00:00:00Z",
        status: "published",
      },
      { slug: "secret", title: "Secret", excerpt: null, published_at: null, status: "draft" },
    ]);
    expect(xml).toContain("https://holavia.example/articles/public");
    expect(xml).not.toContain("secret");
    expect(xml).toContain("Public &amp; calm");
    expect(xml).toContain("&lt;safe&gt;");
  });
  it("BlogPosting includes real word count, topic, language and image dimensions", () => {
    const article = {
      title: "A note",
      body_html: "<p>One two three</p>",
      word_count: 3,
      topic: { name: "Body" },
      cover: null,
      published_at: "2026-11-01",
      updated_at: "2026-11-02",
    } as PublicArticle;
    const seo = { origin: "https://holavia.example", indexable: true, share: null, tagline: null };
    expect(
      blogPostingLd(seo, "https://holavia.example/articles/note", article, "A note"),
    ).toMatchObject({
      wordCount: 3,
      articleSection: "Body",
      inLanguage: "en",
      image: { width: 1200, height: 630 },
    });
    expect(organizationLd(seo).logo.url).toBe("https://holavia.example/icon-512.png");
  });
});
