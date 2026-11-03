import { createFileRoute } from "@tanstack/react-router";
import { siteRuntime, sitemapXml } from "@/lib/public-seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { publicClient, readSitemapEntries } = await import("@/lib/public-data.server");
        const runtime = siteRuntime(request.url, process.env["SITE_URL"]);
        try {
          const data = await readSitemapEntries(publicClient());
          return new Response(sitemapXml(runtime.origin, data), {
            headers: {
              "Content-Type": "application/xml; charset=utf-8",
              "Cache-Control": "public, max-age=3600, s-maxage=3600",
            },
          });
        } catch {
          // Never serve a partial sitemap.
          return new Response("Sitemap temporarily unavailable", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }
      },
    },
  },
});
