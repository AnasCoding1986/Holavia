import { addHeadingIds } from "@/lib/article-toc";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { notFound } from "@tanstack/react-router";
import type { Database } from "@/integrations/supabase/types";
import type { PublicCard, PublicList } from "@/lib/public-types";
import { safePage } from "@/lib/public-types";
import { sanitizeArticleHtml } from "@/lib/sanitize-article";
import { metaDescription } from "@/lib/public-seo";
import sanitizeHtml from "sanitize-html";
import { boundedShareImage } from "@/lib/share-image.server";

export function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("The reader site is temporarily unavailable.");
  return createClient<Database>(url, key, {
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(input instanceof Request ? input.headers : undefined);
        new Headers(init?.headers).forEach((v, k) => headers.set(k, v));
        // Public reads NEVER inherit the caller's bearer session, even for the owner.
        headers.delete("Authorization");
        headers.set("apikey", key);
        if (!key.startsWith("sb_")) headers.set("Authorization", `Bearer ${key}`);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

const IMAGE = "storage_path,widths,width,height,alt_text";
const TOPIC = "id,name,slug,sort_order";
const CARD =
  `id,slug,title,excerpt,published_at,reading_time_minutes,topic_id,topic:topics(${TOPIC}),cover:images!articles_cover_image_id_fkey(${IMAGE})` as const;
type Client = SupabaseClient<Database>;
function fail(error: unknown) {
  if (error) {
    console.error("Public read failed", error);
    throw new Error("These notes couldn't load. Please try again.");
  }
}

/** Generate missing excerpts without sending article bodies in list responses. */
async function cards(client: Client, rows: PublicCard[]) {
  const missing = rows.filter((row) => !row.excerpt?.trim());
  const excerpts = new Map<string, string>();
  if (missing.length) {
    // body_text is fetched solely for fallback excerpts and never returned to the browser.
    const { data, error } = await client
      .from("articles")
      .select("id,body_text")
      .eq("status", "published")
      .in(
        "id",
        missing.map((r) => r.id),
      );
    fail(error);
    for (const row of data ?? [])
      excerpts.set(row.id, row.body_text.replace(/\s+/g, " ").trim().slice(0, 160));
  }
  return rows.map((row) => ({
    ...row,
    excerpt: row.excerpt?.trim() || excerpts.get(row.id) || "",
  }));
}

export async function readSettings(client: Client) {
  const { data, error } = await client
    .from("site_settings")
    .select(
      `blog_title,tagline,home_welcome,footer_text,contact_email,social_links,profile:images!site_settings_profile_image_id_fkey(${IMAGE})`,
    )
    .eq("id", 1)
    .maybeSingle();
  fail(error);
  return (
    data ?? {
      blog_title: "Holavia",
      tagline: null,
      home_welcome: null,
      footer_text: null,
      contact_email: null,
      social_links: {},
      profile: null,
    }
  );
}
export async function readTopics(client: Client) {
  const { data, error } = await client
    .from("topics")
    .select(TOPIC)
    .order("sort_order")
    .order("name");
  fail(error);
  return data ?? [];
}
export async function readShareSettings(client: Client) {
  const { data, error } = await client
    .from("site_settings")
    .select(`blog_title,tagline,share:images!site_settings_default_share_image_id_fkey(${IMAGE})`)
    .eq("id", 1)
    .maybeSingle();
  fail(error);
  return data
    ? { ...data, share: await boundedShareImage(data.share, process.env["SUPABASE_URL"] || "") }
    : { blog_title: "Holavia", tagline: null, share: null };
}
export async function readList(
  client: Client,
  options: { page?: number; pageSize?: number; topicId?: string; excludeId?: string } = {},
): Promise<PublicList> {
  const page = safePage(options.page);
  const pageSize = options.pageSize ?? 12;
  let query = client.from("articles").select(CARD, { count: "exact" }).eq("status", "published");
  if (options.topicId) query = query.eq("topic_id", options.topicId);
  if (options.excludeId) query = query.neq("id", options.excludeId);
  const { data, count, error } = await query
    .order("published_at", { ascending: false })
    .order("id")
    .range((page - 1) * pageSize, page * pageSize - 1);
  // PostgREST answers a range past the last row with PGRST103; that is an empty page, not a failure.
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0, page, pageSize };
  fail(error);
  return { rows: await cards(client, data ?? []), total: count ?? 0, page, pageSize };
}
export async function readHome(client: Client, page: number) {
  const { data, error } = await client
    .from("articles")
    .select(CARD)
    .eq("status", "published")
    .order("featured", { ascending: false })
    .order("published_at", { ascending: false })
    .order("id")
    .limit(1)
    .maybeSingle();
  fail(error);
  const featured = data ? ((await cards(client, [data]))[0] ?? null) : null;
  return {
    featured,
    latest: await readList(client, {
      page,
      pageSize: 9,
      ...(featured ? { excludeId: featured.id } : {}),
    }),
  };
}
export async function readDiscovery(client: Client) {
  const [topics, latest] = await Promise.all([
    readTopics(client),
    readList(client, { pageSize: 3 }),
  ]);
  return { topics, recent: latest.rows };
}
export async function readArticle(client: Client, slug: string) {
  const { data, error } = await client
    .from("articles")
    .select(`${CARD},body_html,body_text,updated_at`)
    .eq("status", "published")
    .eq("slug", slug)
    .maybeSingle();
  fail(error);
  if (!data) throw notFound();
  const { body_text, ...fields } = data;
  const { html, toc } = addHeadingIds(sanitizeArticleHtml(data.body_html));
  const article = {
    ...fields,
    cover: await boundedShareImage(fields.cover, process.env["SUPABASE_URL"] || ""),
    body_html: html,
    toc,
    word_count: body_text.trim().split(/\s+/).filter(Boolean).length,
    meta_description: data.excerpt?.trim() || metaDescription(body_text),
  };
  const related = await readList(client, {
    topicId: data.topic_id,
    excludeId: data.id,
    pageSize: 3,
  });
  const neighbor = async (direction: "previous" | "next") => {
    let query = client
      .from("articles")
      .select("id,slug,title")
      .eq("status", "published")
      .neq("id", data.id);
    if (!data.published_at) return null;
    query =
      direction === "previous"
        ? query.lt("published_at", data.published_at)
        : query.gt("published_at", data.published_at);
    const result = await query
      .order("published_at", { ascending: direction === "next" })
      .order("id")
      .limit(1)
      .maybeSingle();
    fail(result.error);
    return result.data;
  };
  const [previous, next] = await Promise.all([neighbor("previous"), neighbor("next")]);
  return { article, related: related.rows, previous, next };
}

/** Feed reads only published content, in bounded pages; never silently truncate. */
export async function readFeedEntries(client: Client) {
  const articles: import("@/lib/rss").FeedArticle[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await client
      .from("articles")
      .select("slug,title,excerpt,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .order("id")
      .range(from, from + 499);
    fail(error);
    articles.push(...(data ?? []));
    if (!data || data.length < 500) break;
  }
  return articles;
}
export async function readTopic(client: Client, slug: string, page: number) {
  const { data, error } = await client.from("topics").select(TOPIC).eq("slug", slug).maybeSingle();
  fail(error);
  if (!data) throw notFound();
  return { topic: data, list: await readList(client, { page, topicId: data.id }) };
}
export async function readTopicCounts(client: Client) {
  const topics = await readTopics(client);
  return Promise.all(
    topics.map(async (topic) => {
      const { count, error } = await client
        .from("articles")
        .select("id", { head: true, count: "exact" })
        .eq("status", "published")
        .eq("topic_id", topic.id);
      fail(error);
      return { ...topic, count: count ?? 0 };
    }),
  );
}
export async function readPage(client: Client, slug: string) {
  const { data, error } = await client
    .from("pages")
    .select("title,body_html")
    .eq("slug", slug)
    .maybeSingle();
  fail(error);
  if (!data) throw notFound();
  const plain = sanitizeHtml(data.body_html.replace(/<\/[^>]+>|<br\s*\/?\s*>/gi, "$& "), {
    allowedTags: [],
    allowedAttributes: {},
    parser: { decodeEntities: true },
  });
  return {
    ...data,
    body_html: sanitizeArticleHtml(data.body_html),
    meta_description: metaDescription(
      plain
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'"),
    ),
  };
}

/** Existing websearch index determines matching; title/excerpt weights order relevance without a new SQL function. */
export function relevance(card: Pick<PublicCard, "title" | "excerpt">, query: string) {
  const terms =
    query
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter((word) => word !== "or") ?? [];
  const title = card.title.toLowerCase();
  const excerpt = (card.excerpt ?? "").toLowerCase();
  return terms.reduce(
    (score, term) => score + (title.includes(term) ? 4 : 0) + (excerpt.includes(term) ? 1 : 0),
    0,
  );
}
export async function readSearch(client: Client, q: string, page: number): Promise<PublicList> {
  if (!q.trim()) return { rows: [], total: 0, page, pageSize: 12 };
  // Fetch matched lightweight cards in bounded batches so ranking precedes pagination.
  const rows: PublicCard[] = [];
  let total = 0;
  for (let offset = 0; ; offset += 500) {
    const result = await client
      .from("articles")
      .select(CARD, { count: "exact" })
      .eq("status", "published")
      .textSearch("search", q, { config: "english", type: "websearch" })
      .order("published_at", { ascending: false })
      .order("id")
      .range(offset, offset + 499);
    fail(result.error);
    total = result.count ?? 0;
    rows.push(...(result.data ?? []));
    if (rows.length >= total || !result.data?.length) break;
  }
  rows.sort(
    (a, b) =>
      relevance(b, q) - relevance(a, q) ||
      (b.published_at ?? "").localeCompare(a.published_at ?? "") ||
      a.id.localeCompare(b.id),
  );
  return {
    rows: await cards(client, rows.slice((page - 1) * 12, page * 12)),
    total,
    page,
    pageSize: 12,
  };
}

/** Published-only sitemap source, read in pages so large blogs are complete; failures throw. */
export async function readSitemapEntries(client: Client) {
  const topics = await readTopics(client);
  const articles: { slug: string; updated_at: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await client
      .from("articles")
      .select("slug,updated_at")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .order("id")
      .range(from, from + 999);
    fail(error);
    articles.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return { topics: topics.map((t) => ({ slug: t.slug })), articles };
}
