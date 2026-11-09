import { createFileRoute } from "@tanstack/react-router";
import { siteRuntime } from "@/lib/public-seo";
import { rssXml } from "@/lib/rss";

export const Route = createFileRoute("/rss.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { publicClient, readSettings, readFeedEntries } =
          await import("@/lib/public-data.server");
        try {
          const client = publicClient();
          const [settings, articles] = await Promise.all([
            readSettings(client),
            readFeedEntries(client),
          ]);
          const runtime = siteRuntime(request.url, process.env["SITE_URL"]);
          return new Response(rssXml(runtime.origin, settings.blog_title || "Holavia", articles), {
            headers: {
              "Content-Type": "application/rss+xml; charset=utf-8",
              "Cache-Control": "public, max-age=3600, s-maxage=3600",
            },
          });
        } catch {
          return new Response("Feed temporarily unavailable", {
            status: 503,
            headers: { "Cache-Control": "no-store" },
          });
        }
      },
    },
  },
});
