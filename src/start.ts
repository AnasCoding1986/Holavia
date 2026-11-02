import { createStart, createCsrfMiddleware, createMiddleware } from "@tanstack/react-start";

import { attachSupabaseAuth } from "./lib/auth-attacher";
import { renderErrorPage } from "./lib/error-page";
import { siteRuntime } from "./lib/public-seo";

const errorMiddleware = createMiddleware().server(async ({ next }) => {
  try {
    return await next();
  } catch (error) {
    if (error != null && typeof error === "object" && "statusCode" in error) {
      throw error;
    }
    console.error(error);
    return new Response(renderErrorPage(), {
      status: 500,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }
});

// Start installs this automatically when src/start.ts is absent; defining the
// file opts out, so re-add it explicitly to keep server functions protected
// from cross-site requests.
const csrfMiddleware = createCsrfMiddleware({
  filter: (ctx) => ctx.handlerType === "serverFn",
});

const indexingMiddleware = createMiddleware().server(async ({ next, request }) => {
  const runtime = siteRuntime(request.url, process.env["SITE_URL"]);
  const result = await next();
  if (!runtime.indexable || new URL(request.url).pathname === "/search") {
    result.response.headers.set("X-Robots-Tag", "noindex");
  }
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [indexingMiddleware, errorMiddleware, csrfMiddleware],
  functionMiddleware: [attachSupabaseAuth],
}));
