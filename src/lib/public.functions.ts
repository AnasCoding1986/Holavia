import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getRequest } from "@tanstack/react-start/server";
import { safePage } from "@/lib/public-types";
import { siteRuntime } from "@/lib/public-seo";

// Imports remain inside handlers: the browser receives only RPC stubs, never database or sanitizer code.
export const publicSettingsFn = createServerFn({ method: "GET" }).handler(async () => {
  const { publicClient, readSettings, readTopics } = await import("@/lib/public-data.server");
  const client = publicClient();
  // Topics ride along with settings so the header menu and home kicker always match the database.
  const [settings, topics] = await Promise.all([readSettings(client), readTopics(client)]);
  return { ...settings, topics };
});
const input = z.object({
  kind: z.enum(["home", "articles", "article", "topics", "topic", "search", "page", "discovery"]),
  slug: z.string().max(200).default(""),
  q: z.string().max(300).default(""),
  page: z.number().default(1),
});
export const publicReaderFn = createServerFn({ method: "GET" })
  .inputValidator(input)
  .handler(async ({ data }) => {
    const api = await import("@/lib/public-data.server");
    const client = api.publicClient();
    const page = safePage(data.page);
    const runtime = siteRuntime(getRequest().url, process.env["SITE_URL"]);
    const seoPromise = api.readShareSettings(client).then((settings) => ({
      ...runtime,
      ...settings,
    }));
    // Start independent public content and metadata reads together.
    const contentPromise = (async () => {
      switch (data.kind) {
        case "home":
          return {
            kind: "home" as const,
            ...(await api.readHome(client, page)),
            topics: await api.readTopics(client),
          };
        case "articles":
          return { kind: "articles" as const, list: await api.readList(client, { page }) };
        case "article":
          return {
            kind: "article" as const,
            origin: new URL(getRequest().url).origin,
            ...(await api.readArticle(client, data.slug)),
          };
        case "topics":
          return { kind: "topics" as const, topics: await api.readTopicCounts(client) };
        case "topic":
          return { kind: "topic" as const, ...(await api.readTopic(client, data.slug, page)) };
        case "search": {
          const list = await api.readSearch(client, data.q, page);
          return {
            kind: "search" as const,
            q: data.q,
            list,
            ...(!list.total ? await api.readDiscovery(client) : { topics: [], recent: [] }),
          };
        }
        case "discovery":
          return { kind: "discovery" as const, ...(await api.readDiscovery(client)) };
        case "page":
          return { kind: "page" as const, ...(await api.readPage(client, data.slug)) };
      }
    })();
    const [seo, content] = await Promise.all([seoPromise, contentPromise]);
    return { ...content, seo };
  });
