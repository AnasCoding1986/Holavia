import { createFileRoute } from "@tanstack/react-router";

import { MEDIA_FILE_RE, publicStorageBase } from "@/lib/media";

/**
 * /media/<yyyy>/<uuid>/<width>.webp → 302 to the current public storage URL.
 * Fallback for share cards and external use; pages resolve URLs directly.
 */
export const Route = createFileRoute("/media/$")({
  server: {
    handlers: {
      GET: ({ params }) => {
        const path = params._splat ?? "";
        if (!MEDIA_FILE_RE.test(path)) {
          return new Response("Not found", { status: 404 });
        }
        const base = process.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"] || "";
        return new Response(null, {
          status: 302,
          headers: {
            Location: publicStorageBase(base) + path,
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      },
    },
  },
});
