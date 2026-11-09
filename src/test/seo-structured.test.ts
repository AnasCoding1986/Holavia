/* eslint-disable @typescript-eslint/no-explicit-any -- minimal Supabase query stub */
import { describe, expect, it, vi } from "vitest";
import { jsonLdText, robotsTxt, siteRuntime, sitemapXml } from "@/lib/public-seo";

describe("sitemap, robots and JSON-LD", () => {
  it("sitemap.xml never lists drafts", async () => {
    vi.resetModules();
    const rows = [
      { slug: "published-one", updated_at: "2026-10-01T00:00:00Z", status: "published" },
      { slug: "secret-draft", updated_at: "2026-10-02T00:00:00Z", status: "draft" },
    ];
    const filters: [string, string][] = [];
    const chain: any = {
      select: () => chain,
      eq: (c: string, v: string) => (filters.push([c, v]), chain),
      order: () => chain,
      range: async () => ({
        data: rows.filter((r) => filters.every(([c, v]) => (r as any)[c] === v)),
        error: null,
      }),
    };
    const client: any = {
      from: (t: string) =>
        t === "topics"
          ? {
              select: () => ({
                order: () => ({ order: async () => ({ data: [{ slug: "food" }], error: null }) }),
              }),
            }
          : chain,
    };
    const { readSitemapEntries } = await import("@/lib/public-data.server");
    const xml = sitemapXml("https://holavia.com", await readSitemapEntries(client));
    expect(filters).toContainEqual(["status", "published"]);
    expect(xml).toContain(
      "<loc>https://holavia.com/articles/published-one</loc><lastmod>2026-10-01T00:00:00Z</lastmod>",
    );
    expect(xml).toContain("https://holavia.com/topics/food");
    expect(xml).not.toContain("secret-draft");
  });

  it("robots.txt disallows everything on a host other than SITE_URL", () => {
    const txt = robotsTxt(
      siteRuntime("https://preview.example.app/robots.txt", "https://holavia.com"),
    );
    expect(txt).toBe("User-agent: *\nDisallow: /\n");
    expect(txt).not.toContain("Sitemap:");
  });

  it("robots.txt on the SITE_URL host allows the site and lists the sitemap", () => {
    const txt = robotsTxt(siteRuntime("https://holavia.com/robots.txt", "https://holavia.com"));
    expect(txt).toContain("Allow: /\nDisallow: /dashboard");
    expect(txt).toContain("Disallow: /admin\n");
    expect(txt).toContain("Sitemap: https://holavia.com/sitemap.xml");
  });

  it("JSON-LD escapes </script> so content cannot close the tag", () => {
    const text = jsonLdText({ headline: "Hi </script><script>alert(1)</script>" });
    expect(text).not.toContain("</script>");
    expect(text).not.toContain("<");
    expect(JSON.parse(text).headline).toBe("Hi </script><script>alert(1)</script>");
  });
});
