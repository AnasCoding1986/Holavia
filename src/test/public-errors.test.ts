/* eslint-disable @typescript-eslint/no-explicit-any -- minimal route and Supabase stubs */
import { QueryClient } from "@tanstack/react-query";
import { createRouter, isNotFound } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import { routeTree } from "@/routeTree.gen";
import { Route as rootRoute } from "@/routes/__root";
import { Route as articlesRoute } from "@/routes/articles.index";
import { Route as searchRoute } from "@/routes/search";
import { readList } from "@/lib/public-data.server";
import { isPastLastPage, safePage } from "@/lib/public-types";

function stubContext(data: unknown) {
  return { queryClient: { ensureQueryData: async () => data } } as any;
}
async function loaderError(route: any, data: unknown, deps: unknown) {
  try {
    await route.options.loader({ context: stubContext(data), deps, params: {} });
    return null;
  } catch (error) {
    return error;
  }
}

describe("public error pages", () => {
  it("treats non-positive or fractional page values as page 1", () => {
    for (const value of ["0", "-3", "1.5", "abc", undefined]) expect(safePage(value)).toBe(1);
    expect(safePage("2")).toBe(2);
  });

  it("a range past the last row reads as an empty page instead of failing", async () => {
    const chain: any = {
      select: () => chain,
      eq: () => chain,
      order: () => chain,
      range: async () => ({ data: null, count: 3, error: { code: "PGRST103", message: "range" } }),
    };
    const list = await readList({ from: () => chain } as any, { page: 99 });
    expect(list.rows).toEqual([]);
    expect(isPastLastPage(list)).toBe(true);
  });

  it("a page beyond the last page returns not found (404)", async () => {
    const empty = { rows: [], total: 3, page: 2, pageSize: 12 };
    expect(
      isNotFound(await loaderError(articlesRoute, { kind: "articles", list: empty }, { page: 2 })),
    ).toBe(true);
    expect(
      isNotFound(
        await loaderError(searchRoute, { kind: "search", list: empty }, { page: 2, q: "x" }),
      ),
    ).toBe(true);
    const first = { rows: [], total: 0, page: 1, pageSize: 12 };
    expect(await loaderError(articlesRoute, { kind: "articles", list: first }, { page: 1 })).toBe(
      null,
    );
  });

  it("an unknown URL matches only the root not-found page, with noindex", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/no-such-page");
    expect(matches.map((m) => m.routeId)).toEqual(["__root__"]);
    const head = (rootRoute.options.head as any)({
      loaderData: { origin: "https://holavia.example", indexable: true },
      matches,
    });
    const meta = head.meta as Record<string, string>[];
    expect(meta).toContainEqual({ name: "robots", content: "noindex, nofollow" });
    expect(meta).toContainEqual({ title: "Page not found · Holavia" });
    expect(meta).toContainEqual({
      property: "og:image",
      content: "https://holavia.example/og-default.png",
    });
    expect(meta.some((m) => m["title"]?.startsWith("Holavia —"))).toBe(false);
  });

  it("primes recent-note data only for unknown URLs, never adds a home request", async () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const discovery = { kind: "discovery", recent: [{ id: "published-note" }], topics: [] };
    const calls: unknown[] = [];
    const context = {
      queryClient: {
        ensureQueryData: async (options: unknown) => {
          calls.push(options);
          return discovery;
        },
      },
    };
    const beforeLoad = rootRoute.options.beforeLoad as any;
    expect(await beforeLoad({ context, matches: router.matchRoutes("/") })).toEqual({
      discovery: undefined,
    });
    expect(calls).toHaveLength(0);
    expect(await beforeLoad({ context, matches: router.matchRoutes("/missing") })).toEqual({
      discovery,
    });
    expect(calls).toHaveLength(1);
  });
});
