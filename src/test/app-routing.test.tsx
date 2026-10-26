import { QueryClient } from "@tanstack/react-query";
import { createRouter, isRedirect, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { Route as indexRoute } from "@/routes/index";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("redirects / to the existing /login page", () => {
    const beforeLoad = indexRoute.options.beforeLoad;
    expect(typeof beforeLoad).toBe("function");
    if (typeof beforeLoad !== "function") return;

    let redirectResult: unknown;
    try {
      beforeLoad({} as never);
    } catch (error) {
      redirectResult = error;
    }

    expect(isRedirect(redirectResult)).toBe(true);
    if (isRedirect(redirectResult)) {
      expect(redirectResult.options.to).toBe("/login");
      expect(redirectResult.options.replace).toBe(true);
    }
  });

  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("renders the articles list only at /dashboard/articles", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/dashboard/articles");

    expect(matches.at(-1)?.routeId).toBe("/dashboard/articles/");
  });

  it("renders the editor — not the list — at /dashboard/articles/$id", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/dashboard/articles/some-draft-id");

    expect(matches.at(-1)?.routeId).toBe("/dashboard/articles/$id");
    expect(matches.map((m) => m.routeId)).not.toContain("/dashboard/articles/");
  });
});
