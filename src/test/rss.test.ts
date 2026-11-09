import { describe, it, expect } from "vitest";
import { rssXml } from "@/lib/rss";
import { blogPostingLd, organizationLd } from "@/lib/public-seo";
import type { PublicArticle } from "@/lib/public-types";
import { readFeedEntries } from "@/lib/public-data.server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

describe("public feed and sharing", () => {
  it("feed database query explicitly filters published articles", async () => {
    const filters: [string, string][] = [];
    const rows = [
      {
        slug: "published",
        title: "Published",
        excerpt: null,
        published_at: null,
        status: "published",
      },
      { slug: "draft", title: "Draft", excerpt: null, published_at: null, status: "draft" },
    ];
    const query = {
      select: () => query,
      eq: (column: string, value: string) => {
        filters.push([column, value]);
        return query;
      },
      order: () => query,
      range: async () => ({
        data: rows.filter((row) =>
          filters.every(([column, value]) => row[column as keyof typeof row] === value),
        ),
        error: null,
      }),
    };
    const client = { from: () => query } as unknown as SupabaseClient<Database>;
    expect((await readFeedEntries(client)).map((row) => row.slug)).toEqual(["published"]);
    expect(filters).toEqual([["status", "published"]]);
  });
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
