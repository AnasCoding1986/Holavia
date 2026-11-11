import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Database, Json } from "@/integrations/supabase/types";
import { rebuildFigures, collectFigures, pruneFigures, type FigureImage } from "@/lib/article-figures";
import { readingTimeMinutes } from "@/lib/reading-time";
import { requireOwner } from "@/lib/require-owner";
import { articleTextFromHtml, sanitizeArticleHtml } from "@/lib/sanitize-article";
import { randomSlugSuffix, slugify, uniqueSlug } from "@/lib/slug";

export const ARTICLES_PAGE_SIZE = 20;

/**
 * Every function here is guarded by requireOwner: a valid bearer session
 * plus the owner role, checked server-side. All writes go through the
 * signed-in user's own client — RLS stays the real protection.
 */

export const listTopicsFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("topics")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error("Could not load topics.");
    return data;
  });

const listInput = z.object({
  q: z.string().default(""),
  status: z.string().default("all"),
  topicId: z.string().default(""),
  page: z.number().int().default(1),
});

export const listArticlesFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .inputValidator(listInput)
  .handler(async ({ context, data }) => {
    let query = context.supabase
      .from("articles")
      .select(
        "id, title, slug, status, featured, excerpt, body_html, topic_id, published_at, updated_at, reading_time_minutes",
        { count: "exact" },
      )
      .order("updated_at", { ascending: false });

    if (data.q) query = query.ilike("title", `%${data.q}%`);
    if (data.status === "draft" || data.status === "published") {
      query = query.eq("status", data.status);
    }
    if (data.topicId) query = query.eq("topic_id", data.topicId);

    const from = (Math.max(1, data.page) - 1) * ARTICLES_PAGE_SIZE;
    query = query.range(from, from + ARTICLES_PAGE_SIZE - 1);

    const { data: rows, count, error } = await query;
    if (error) throw new Error("Could not load articles.");
    return { rows: rows ?? [], total: count ?? 0, pageSize: ARTICLES_PAGE_SIZE };
  });

export const getArticleFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: article, error } = await context.supabase
      .from("articles")
      .select(
        "id, title, slug, status, featured, excerpt, body_json, body_html, body_text, topic_id, cover_image_id, published_at, reading_time_minutes, created_at, updated_at",
      )
      .eq("id", data.id)
      .single();
    if (error) throw new Error("Article not found.");
    return article;
  });

export const createDraftFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const { data: topics, error: topicError } = await context.supabase
      .from("topics")
      .select("id")
      .order("sort_order", { ascending: true })
      .limit(1);
    if (topicError || !topics?.length) {
      throw new Error("There is no topic yet — create one before writing.");
    }
    const { data: article, error } = await context.supabase
      .from("articles")
      .insert({
        title: "Untitled draft",
        slug: `untitled-${randomSlugSuffix()}`,
        topic_id: topics[0]!.id,
      })
      .select("id")
      .single();
    if (error) throw new Error("Could not create the draft.");
    return article;
  });

const saveInput = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, "Please give the article a title.").max(200),
  slug: z.string().trim().max(120),
  topicId: z.string().uuid(),
  excerpt: z.string().max(200).nullable(),
  bodyJson: z.record(z.string(), z.unknown()),
  bodyHtml: z.string(),
  coverImageId: z.string().uuid().nullable().default(null),
});

type SaveInput = z.infer<typeof saveInput>;

/**
 * The server, never the browser, decides what is stored: sanitized HTML,
 * plain text, reading time and a unique slug (with -2, -3 … on conflict).
 */
async function prepareWrite(
  supabase: SupabaseClient<Database>,
  data: SaveInput,
): Promise<{
  title: string;
  slug: string;
  topic_id: string;
  excerpt: string | null;
  body_json: Json;
  body_html: string;
  body_text: string;
  reading_time_minutes: number;
  cover_image_id: string | null;
}> {
  // Figures are rebuilt from the images table; the browser's img markup is ignored.
  const ids = [...new Set(collectFigures(data.bodyJson).map((f) => f.imageId))].filter(
    (id) => z.string().uuid().safeParse(id).success,
  );
  const images = new Map<string, FigureImage>();
  if (ids.length) {
    const { data: rows, error } = await supabase
      .from("images")
      .select("id, storage_path, widths, width, height, alt_text")
      .in("id", ids);
    if (error) throw new Error("Could not load the article's pictures.");
    for (const row of rows ?? []) images.set(row.id, row);
  }
  const cleanHtml = sanitizeArticleHtml(rebuildFigures(data.bodyHtml, data.bodyJson, images));
  // body_json keeps exactly the figures that made it into the HTML, so the
  // editor and the public page can never disagree about a picture.
  const cleanJson = pruneFigures(data.bodyJson, images);
  const bodyText = articleTextFromHtml(cleanHtml);
  const baseSlug = slugify(data.slug || data.title);

  const { data: conflicts } = await supabase
    .from("articles")
    .select("slug")
    .neq("id", data.id)
    .or(`slug.eq.${baseSlug},slug.like.${baseSlug}-%`);
  const finalSlug = uniqueSlug(
    baseSlug,
    (conflicts ?? []).map((row) => row.slug),
  );

  return {
    title: data.title,
    slug: finalSlug,
    topic_id: data.topicId,
    excerpt: data.excerpt?.trim() ? data.excerpt.trim() : null,
    body_json: cleanJson as Json,
    body_html: cleanHtml,
    body_text: bodyText,
    reading_time_minutes: readingTimeMinutes(bodyText),
    cover_image_id: data.coverImageId,
  };
}

/** Autosave for drafts. Refuses to touch published articles. */
export const saveDraftFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(saveInput)
  .handler(async ({ context, data }) => {
    const values = await prepareWrite(context.supabase, data);
    const { data: row, error } = await context.supabase
      .from("articles")
      .update(values)
      .eq("id", data.id)
      .eq("status", "draft")
      .select("slug, updated_at")
      .single();
    if (error) throw new Error("Could not save the draft.");
    return row;
  });

/** Explicit "Update article" for published articles — the only way live content changes. */
export const updatePublishedFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(saveInput)
  .handler(async ({ context, data }) => {
    const values = await prepareWrite(context.supabase, data);
    const { data: row, error } = await context.supabase
      .from("articles")
      .update(values)
      .eq("id", data.id)
      .eq("status", "published")
      .select("slug, updated_at")
      .single();
    if (error) throw new Error("Could not update the article.");
    return row;
  });

const statusInput = z.object({
  id: z.string().uuid(),
  status: z.enum(["draft", "published"]),
});

export const setArticleStatusFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(statusInput)
  .handler(async ({ context, data }) => {
    if (data.status === "published") {
      const { data: article, error } = await context.supabase
        .from("articles")
        .select("title, slug, topic_id, body_text")
        .eq("id", data.id)
        .single();
      if (error) throw new Error("Article not found.");
      const missing: string[] = [];
      if (!article.title.trim()) missing.push("a title");
      if (!article.body_text.trim()) missing.push("some body text");
      if (!article.topic_id) missing.push("a topic");
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) missing.push("a valid slug");
      if (missing.length) {
        throw new Error(`Before publishing, add ${missing.join(", ")}.`);
      }
    }
    // published_at is set once by the database trigger — never sent from here.
    const { data: row, error } = await context.supabase
      .from("articles")
      .update({ status: data.status })
      .eq("id", data.id)
      .select("id, status, published_at, updated_at")
      .single();
    if (error) throw new Error("Could not change the status.");
    return row;
  });

const featureInput = z.object({
  id: z.string().uuid(),
  featured: z.boolean(),
});

export const setArticleFeaturedFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(featureInput)
  .handler(async ({ context, data }) => {
    if (data.featured) {
      const { data: article, error } = await context.supabase
        .from("articles")
        .select("status")
        .eq("id", data.id)
        .single();
      if (error) throw new Error("Article not found.");
      if (article.status !== "published") {
        throw new Error("Only published articles can be featured.");
      }
      // One featured article at a time: clear the current one first.
      const { error: clearError } = await context.supabase
        .from("articles")
        .update({ featured: false })
        .eq("featured", true)
        .neq("id", data.id);
      if (clearError) throw new Error("Could not update the featured article.");
    }
    const { error } = await context.supabase
      .from("articles")
      .update({ featured: data.featured })
      .eq("id", data.id);
    if (error) throw new Error("Could not update the featured article.");
    return { ok: true as const };
  });

export const deleteArticleFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("articles").delete().eq("id", data.id);
    if (error) throw new Error("Could not delete the article.");
    return { ok: true as const };
  });

export const overviewStatsFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const [drafts, published, recent] = await Promise.all([
      context.supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", "draft"),
      context.supabase
        .from("articles")
        .select("id", { count: "exact", head: true })
        .eq("status", "published"),
      context.supabase
        .from("articles")
        .select("id, title, status, updated_at")
        .order("updated_at", { ascending: false })
        .limit(5),
    ]);
    if (drafts.error || published.error || recent.error) {
      throw new Error("Could not load the overview.");
    }
    return {
      drafts: drafts.count ?? 0,
      published: published.count ?? 0,
      recent: recent.data ?? [],
    };
  });
