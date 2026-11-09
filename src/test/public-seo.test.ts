import { describe, expect, it } from "vitest";
import {
  applyIndexingHeader,
  canonicalUrl,
  metaDescription,
  readerHead,
  shareImage,
  siteRuntime,
} from "@/lib/public-seo";
import type { PublicArticle, PublicImage } from "@/lib/public-types";

const origin = "https://holavia.example";
const picture: PublicImage = {
  storage_path: "2026/00000000-0000-0000-0000-000000000001",
  widths: [480, 960, 1600],
  width: 1600,
  height: 1067,
  alt_text: "Oats with berries",
};
const seo = { origin, indexable: true, tagline: null, share: null };
const article: PublicArticle = {
  id: "note",
  slug: "note",
  title: "Oats",
  excerpt: "Daily oats",
  meta_description: "Daily oats",
  published_at: "2026-10-29T12:00:00Z",
  updated_at: "2026-10-29T13:00:00Z",
  reading_time_minutes: 1,
  topic_id: "food",
  topic: { id: "food", slug: "food", name: "Food", sort_order: 1 },
  cover: null,
  body_html: "<p>Oats</p>",
  toc: [],
};
function values(head: ReturnType<typeof readerHead>) {
  return Object.fromEntries(
    head.meta.map((tag) => [
      "property" in tag ? tag.property : "name" in tag ? tag.name : "title",
      "content" in tag ? tag.content : tag.title,
    ]),
  );
}
describe("Production indexing and canonical rules", () => {
  it("sets X-Robots-Tag noindex for nonproduction pages and search only", () => {
    for (const path of ["/", "/articles/note", "/login", "/dashboard/topics"]) {
      const response = new Response("page");
      applyIndexingHeader(response, siteRuntime(`${origin}${path}`), path);
      expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
    }
    const search = new Response("search");
    applyIndexingHeader(search, siteRuntime(origin, origin), "/search");
    expect(search.headers.get("X-Robots-Tag")).toBe("noindex");
    const home = new Response("home");
    applyIndexingHeader(home, siteRuntime(origin, origin), "/");
    expect(home.headers.has("X-Robots-Tag")).toBe(false);
  });
  it("blocks indexing when SITE_URL is absent or invalid", () => {
    expect(siteRuntime(`${origin}/`).indexable).toBe(false);
    expect(siteRuntime(`${origin}/`, "not-a-url").indexable).toBe(false);
    expect(siteRuntime(`${origin}/`, "ftp://holavia.example").indexable).toBe(false);
    expect(siteRuntime(`${origin}/`).origin).toBe(origin);
  });
  it("allows indexing only on the configured host including port", () => {
    expect(siteRuntime(`${origin}/`, origin).indexable).toBe(true);
    expect(siteRuntime("https://preview.example/", origin)).toEqual({ origin, indexable: false });
    expect(siteRuntime("https://holavia.example:444/", origin).indexable).toBe(false);
  });
  it("keeps only page=N for pages after page 1", () => {
    expect(canonicalUrl(origin, "/articles?page=1&q=oats&utm_source=test#top", 1)).toBe(
      `${origin}/articles`,
    );
    expect(canonicalUrl(origin, "/articles?q=oats", 2)).toBe(`${origin}/articles?page=2`);
  });
  it("search remains noindex even on the production host", () => {
    expect(
      values(
        readerHead({ seo, path: "/search", title: "Search", description: "Search", noindex: true }),
      )["robots"],
    ).toBe("noindex, nofollow");
    expect(
      values(
        readerHead({
          seo: { ...seo, indexable: false },
          path: "/",
          title: "Home",
          description: "Home",
        }),
      )["robots"],
    ).toBe("noindex, nofollow");
    expect(
      values(readerHead({ seo, path: "/", title: "Home", description: "Home" })),
    ).not.toHaveProperty("robots");
  });
});
describe("Share image and article rules", () => {
  it("prefers a variant close to 1200 and reports its actual dimensions and alt", () => {
    expect(shareImage(origin, picture)).toEqual({
      url: `${origin}/media/${picture.storage_path}/960.webp`,
      width: 960,
      height: 640,
      alt: "Oats with berries",
    });
  });
  it("otherwise chooses the largest available variant", () => {
    expect(
      shareImage(origin, { ...picture, widths: [480, 960], width: 960, height: 640 }).width,
    ).toBe(960);
    expect(
      shareImage(origin, { ...picture, widths: [480, 960], width: 960, height: 640 }).height,
    ).toBe(640);
  });
  it("prefers article cover, then settings image, then the 1200x630 default", () => {
    const options = {
      seo: { ...seo, share: picture },
      path: "/articles/note",
      title: "Oats",
      description: "Daily oats",
      article,
    };
    expect(values(readerHead(options))["og:image"]).toBe(
      `${origin}/media/${picture.storage_path}/960.webp`,
    );
    expect(
      values(
        readerHead({
          ...options,
          article: { ...article, cover: { ...picture, widths: [480], width: 480, height: 320 } },
        }),
      )["og:image"],
    ).toBe(`${origin}/media/${picture.storage_path}/480.webp`);
    expect(shareImage(origin)).toMatchObject({
      url: `${origin}/og-default.png`,
      width: 1200,
      height: 630,
    });
  });
  it("sets published time and section but modified time only after the visible update threshold", () => {
    const options = {
      seo,
      path: "/articles/note",
      title: "Oats",
      description: "Daily oats",
      article,
    };
    expect(values(readerHead(options))).toMatchObject({
      "og:type": "article",
      "article:published_time": "2026-10-29T12:00:00Z",
      "article:section": "Food",
    });
    expect(values(readerHead(options))).not.toHaveProperty("article:modified_time");
    expect(
      values(
        readerHead({ ...options, article: { ...article, updated_at: "2026-10-29T13:00:01Z" } }),
      )["article:modified_time"],
    ).toBe("2026-10-29T13:00:01Z");
  });
  it("normalizes body text and limits the fallback description to 155 characters", () => {
    expect(metaDescription("  Oats\n and  berries  ")).toBe("Oats and berries");
    expect(metaDescription("a".repeat(200))).toBe("a".repeat(155));
  });
});
