import { createFileRoute } from "@tanstack/react-router";
import { robotsTxt, siteRuntime } from "@/lib/public-seo";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(robotsTxt(siteRuntime(request.url, process.env["SITE_URL"])), {
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        }),
    },
  },
});
