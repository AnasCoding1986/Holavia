import { createClient } from "@supabase/supabase-js";
import { isNotFound } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";
import type { Database } from "@/integrations/supabase/types";
import {
  readArticle,
  readHome,
  readList,
  readSearch,
  readTopic,
  readTopicCounts,
  readDiscovery,
} from "@/lib/public-data.server";
import { cacheReaderResponse } from "@/lib/public-path";
import { PUBLIC_CACHE_CONTROL, showUpdatedDate } from "@/lib/public-types";

const topic = { id: "topic-food", name: "Food", slug: "food", sort_order: 1 };
function article(id: string, status = "published", overrides = {}) {
  return {
    id,
    slug: id,
    title: id,
    excerpt: "A practical note",
    published_at: "2026-10-29T12:00:00Z",
    updated_at: "2026-10-29T12:00:00Z",
    status,
    featured: false,
    reading_time_minutes: 2,
    topic_id: topic.id,
    topic,
    cover: null,
    body_html: "<p>Real content</p>",
    body_text: "Real content",
    ...overrides,
  };
}
/** Exercise real Supabase query construction with a fetch fake, not a mocked read function. */
function fixture(rows: ReturnType<typeof article>[]) {
  const requests: URL[] = [];
  const client = createClient<Database>("https://reader.test", "public-test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(
          typeof input === "string" ? input : input instanceof URL ? input : input.url,
        );
        requests.push(url);
        let data: Record<string, unknown>[] = url.pathname.endsWith("/topics")
          ? [topic]
          : [...rows];
        for (const [key, value] of url.searchParams) {
          if (["select", "order", "limit", "offset", "search"].includes(key)) continue;
          const dot = value.indexOf(".");
          const op = value.slice(0, dot);
          const target = value.slice(dot + 1);
          if (op === "eq") data = data.filter((r) => String(r[key]) === target);
          if (op === "neq") data = data.filter((r) => String(r[key]) !== target);
          if (op === "lt") data = data.filter((r) => String(r[key]) < target);
          if (op === "gt") data = data.filter((r) => String(r[key]) > target);
          if (op === "in")
            data = data.filter((r) => target.slice(1, -1).split(",").includes(String(r[key])));
        }
        const search = url.searchParams.get("search");
        if (search) {
          const q = search.slice(search.indexOf(".") + 1).toLowerCase();
          data = data.filter((r) =>
            `${r["title"]} ${r["body_text"]} ${r["excerpt"]}`.toLowerCase().includes(q),
          );
        }
        const order = url.searchParams.get("order") ?? "";
        data.sort((a, b) => {
          for (const clause of order.split(",")) {
            const [key = "", direction] = clause.split(".");
            const v = String(a[key]).localeCompare(String(b[key]));
            if (v) return direction === "desc" ? -v : v;
          }
          return 0;
        });
        const total = data.length;
        const offset = Number(url.searchParams.get("offset") ?? 0);
        const limit = Number(url.searchParams.get("limit") ?? total);
        data = data.slice(offset, offset + limit);
        const fields = url.searchParams.get("select") ?? "";
        data = data.map((row) =>
          Object.fromEntries(
            Object.entries(row).filter(
              ([key]) =>
                fields.split(",").includes(key) ||
                (key === "topic" && fields.includes("topic:")) ||
                (key === "cover" && fields.includes("cover:")),
            ),
          ),
        );
        return new Response(init?.method === "HEAD" ? null : JSON.stringify(data), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "content-range": `0-${Math.max(0, data.length - 1)}/${total}`,
          },
        });
      },
    },
  });
  return { client, requests };
}
function publishedOnly(requests: URL[]) {
  for (const url of requests.filter((r) => r.pathname.endsWith("/articles")))
    expect(url.searchParams.get("status")).toBe("eq.published");
}
describe("Public article privacy and loading", () => {
  it("discovery returns three newest published notes and ordered database topics, never drafts", async () => {
    const { client, requests } = fixture([
      article("old", "published", { published_at: "2026-10-26T12:00:00Z" }),
      article("third", "published", { published_at: "2026-10-27T12:00:00Z" }),
      article("second", "published", { published_at: "2026-10-28T12:00:00Z" }),
      article("first"),
      article("secret", "draft", { published_at: "2026-10-30T12:00:00Z" }),
    ]);
    const result = await readDiscovery(client);
    expect(result.recent.map((row) => row.id)).toEqual(["first", "second", "third"]);
    expect(result.topics).toEqual([topic]);
    expect(
      requests.find((url) => url.pathname.endsWith("/topics"))?.searchParams.get("order"),
    ).toBe("sort_order.asc,name.asc");
    publishedOnly(requests);
  });
  it("returns the same not-found result for a draft slug and an unknown slug", async () => {
    const { client, requests } = fixture([article("private-draft", "draft")]);
    for (const slug of ["private-draft", "missing"]) {
      let error: unknown;
      try {
        await readArticle(client, slug);
      } catch (caught) {
        error = caught;
      }
      expect(isNotFound(error)).toBe(true);
    }
    publishedOnly(requests);
  });
  it("search never returns drafts and uses English websearch", async () => {
    const { client, requests } = fixture([
      article("sleep published"),
      article("sleep secret", "draft"),
    ]);
    const result = await readSearch(client, "sleep", 1);
    expect(result.rows.map((r) => r.id)).toEqual(["sleep published"]);
    expect(result.total).toBe(1);
    expect(requests[0]?.searchParams.get("search")).toBe("wfts(english).sleep");
    publishedOnly(requests);
  });
  it("related and previous/next lists exclude drafts", async () => {
    const { client, requests } = fixture([
      article("main"),
      article("related"),
      article("secret", "draft"),
      article("older", "published", { published_at: "2026-10-28T12:00:00Z" }),
    ]);
    const result = await readArticle(client, "main");
    expect(result.related.map((r) => r.id).sort()).toEqual(["older", "related"]);
    expect(result.previous?.id).toBe("older");
    expect(result.next).toBeNull();
    publishedOnly(requests);
  });
  it("home falls back to the latest published article when nothing is featured", async () => {
    const { client, requests } = fixture([
      article("old", "published", { published_at: "2026-10-28T12:00:00Z" }),
      article("latest"),
      article("secret", "draft", { featured: true, published_at: "2026-10-30T12:00:00Z" }),
    ]);
    const result = await readHome(client, 1);
    expect(result.featured?.id).toBe("latest");
    expect(result.latest.rows.map((r) => r.id)).toEqual(["old"]);
    expect(result.latest.pageSize).toBe(9);
    publishedOnly(requests);
  });
  it("home prefers a featured published article over a newer note", async () => {
    const { client } = fixture([
      article("featured", "published", { featured: true, published_at: "2026-10-28T12:00:00Z" }),
      article("latest"),
    ]);
    expect((await readHome(client, 1)).featured?.id).toBe("featured");
  });
  it("article and topic listings paginate 12 published rows", async () => {
    const { client, requests } = fixture([
      ...Array.from({ length: 15 }, (_, i) => article(`note-${String(i).padStart(2, "0")}`)),
      article("draft", "draft"),
    ]);
    const list = await readList(client, { page: 2 });
    expect(list.rows).toHaveLength(3);
    expect(list.total).toBe(15);
    expect(list.pageSize).toBe(12);
    expect((await readTopic(client, "food", 1)).list.rows).toHaveLength(12);
    expect((await readTopicCounts(client))[0]?.count).toBe(15);
    publishedOnly(requests);
  });
  it("missing excerpt is limited to 160 characters with no body in list DTOs", async () => {
    const { client, requests } = fixture([
      article("note", "published", { excerpt: null, body_text: "a".repeat(200) }),
    ]);
    const list = await readList(client);
    expect(list.rows[0]?.excerpt).toBe("a".repeat(160));
    expect(list.rows[0]).not.toHaveProperty("body_text");
    expect(list.rows[0]).not.toHaveProperty("body_html");
    expect(list.rows[0]).not.toHaveProperty("body_json");
    publishedOnly(requests);
  });
  it("article SEO uses excerpt or 155 body-text characters without returning body_text", async () => {
    const { client } = fixture([
      article("excerpt", "published", { excerpt: "Actual excerpt", body_text: "ignored body" }),
      article("fallback", "published", { excerpt: null, body_text: "b".repeat(200) }),
    ]);
    expect((await readArticle(client, "excerpt")).article.meta_description).toBe("Actual excerpt");
    const result = (await readArticle(client, "fallback")).article;
    expect(result.meta_description).toBe("b".repeat(155));
    expect(result).not.toHaveProperty("body_text");
  });
  it("ranks title relevance ahead of an excerpt match before pagination", async () => {
    const { client } = fixture([
      article("excerpt-match", "published", {
        excerpt: "sleep matters",
        published_at: "2026-10-30T12:00:00Z",
      }),
      article("sleep title"),
    ]);
    expect((await readSearch(client, "sleep", 1)).rows.map((r) => r.id)).toEqual([
      "sleep title",
      "excerpt-match",
    ]);
  });
});
describe("Public response and date rules", () => {
  it("shows last updated only more than one hour after publication", () => {
    expect(showUpdatedDate("2026-10-29T12:00:00Z", "2026-10-29T13:00:00Z")).toBe(false);
    expect(showUpdatedDate("2026-10-29T12:00:00Z", "2026-10-29T13:00:01Z")).toBe(true);
  });
  it("sets the exact public HTML cache policy", () => {
    const result = cacheReaderResponse(
      new Request("https://holavia.test/articles/note"),
      new Response("article", { headers: { "content-type": "text/html" } }),
    );
    expect(result.headers.get("cache-control")).toBe(PUBLIC_CACHE_CONTROL);
    expect(PUBLIC_CACHE_CONTROL).toBe("public, s-maxage=300, stale-while-revalidate=86400");
  });
  it("never adds public caching to login, dashboard, RPC, errors or personalized responses", () => {
    for (const path of ["/login", "/reset-password", "/dashboard/articles", "/_serverFn/123"]) {
      expect(
        cacheReaderResponse(
          new Request(`https://holavia.test${path}`),
          new Response("page", { headers: { "content-type": "text/html" } }),
        ).headers.has("cache-control"),
      ).toBe(false);
    }
    for (const response of [
      new Response("missing", { status: 404, headers: { "content-type": "text/html" } }),
      new Response("private", {
        headers: { "content-type": "text/html", "set-cookie": "private=1" },
      }),
    ]) {
      expect(
        cacheReaderResponse(new Request("https://holavia.test/"), response).headers.has(
          "cache-control",
        ),
      ).toBe(false);
    }
  });
});
