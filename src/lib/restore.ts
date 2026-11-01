import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database, Json } from "@/integrations/supabase/types";
import type { BackupFile } from "@/lib/backup-schema";
import { sanitizeArticleHtml } from "@/lib/sanitize-article";

type Client = SupabaseClient<Database>;
type Tables = Database["public"]["Tables"];

export type RestoreCounts = { add: number; update: number };
export type RestoreSummary = {
  topics: RestoreCounts;
  images: RestoreCounts;
  articles: RestoreCounts;
  pages: RestoreCounts;
  settings: RestoreCounts;
};

/**
 * Insertable columns per table, shared by export, restore reads and undo.
 * Never select "*": articles.search is generated and rejects upserts.
 */
export const BACKUP_COLUMNS = {
  site_settings:
    "id, blog_title, tagline, home_welcome, footer_text, social_links, contact_email, profile_image_id, default_share_image_id, last_backup_at, updated_at",
  topics: "id, name, slug, sort_order, created_at",
  pages: "slug, title, body_json, body_html, updated_at",
  images: "id, storage_path, alt_text, caption, width, height, widths, bytes, created_at",
  articles:
    "id, title, slug, excerpt, body_json, body_html, body_text, status, topic_id, cover_image_id, featured, published_at, reading_time_minutes, created_at, updated_at",
} as const;

/** Refuses to start unless the signed-in user is the owner. */
export async function assertOwner(client: Client) {
  const { data: auth } = await client.auth.getUser();
  const userId = auth.user?.id;
  if (!userId) throw new Error("Please sign in again.");
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "owner" });
  if (error || data !== true) throw new Error("Only the owner can do this.");
}

const PAGE = 1000;

/** Every row of the five content tables, read in pages of 1000, in the browser. */
export async function exportBackup(client: Client) {
  await assertOwner(client);
  async function all<T>(
    read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  ) {
    const out: T[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await read(from, from + PAGE - 1);
      if (error) throw new Error("Could not read everything for the backup.");
      out.push(...(data ?? []));
      if (!data || data.length < PAGE) return out;
    }
  }
  const c = BACKUP_COLUMNS;
  const [site_settings, topics, pages, images, articles] = await Promise.all([
    all((f, t) => client.from("site_settings").select(c.site_settings).order("id").range(f, t)),
    all((f, t) =>
      client.from("topics").select(c.topics).order("sort_order").order("id").range(f, t),
    ),
    all((f, t) => client.from("pages").select(c.pages).order("slug").range(f, t)),
    all((f, t) =>
      client.from("images").select(c.images).order("created_at").order("id").range(f, t),
    ),
    all((f, t) =>
      client.from("articles").select(c.articles).order("created_at").order("id").range(f, t),
    ),
  ]);
  return { site_settings, topics, pages, images, articles };
}

const CHUNK = 100;
function chunks<T>(rows: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < rows.length; i += CHUNK) out.push(rows.slice(i, i + CHUNK));
  return out;
}

async function existingRows<K extends "topics" | "images" | "articles">(
  client: Client,
  table: K,
  ids: string[],
): Promise<Omit<Tables[K]["Row"], "search">[]> {
  const out: Omit<Tables[K]["Row"], "search">[] = [];
  for (const part of chunks(ids)) {
    const { data, error } = await (client.from(table) as unknown as ReturnType<Client["from"]>)
      .select(BACKUP_COLUMNS[table])
      .in("id", part as never);
    if (error) throw new Error(`Could not read the current ${table}.`);
    out.push(...((data ?? []) as unknown as Omit<Tables[K]["Row"], "search">[]));
  }
  return out;
}

async function existingIds(client: Client, table: "topics" | "images", ids: string[]) {
  const found = new Set<string>();
  for (const part of chunks(ids)) {
    const { data, error } = await client.from(table).select("id").in("id", part);
    if (error) throw new Error(`Could not read the current ${table}.`);
    for (const row of data ?? []) found.add(row.id);
  }
  return found;
}

const counts = (total: number, existing: number): RestoreCounts => ({
  add: total - existing,
  update: existing,
});

/**
 * Reads the current rows the file touches and checks every reference
 * (topic, cover picture, profile/share picture) resolves to a row in the
 * file or the database. Nothing is written here.
 */
export async function planRestore(client: Client, file: BackupFile) {
  const [topics, images, articles] = await Promise.all([
    existingRows(
      client,
      "topics",
      file.topics.map((r) => r.id),
    ),
    existingRows(
      client,
      "images",
      file.images.map((r) => r.id),
    ),
    existingRows(
      client,
      "articles",
      file.articles.map((r) => r.id),
    ),
  ]);
  const { data: pages, error: pageError } = await client
    .from("pages")
    .select(BACKUP_COLUMNS.pages);
  const { data: settings, error: settingsError } = await client
    .from("site_settings")
    .select(BACKUP_COLUMNS.site_settings)
    .eq("id", 1);
  if (pageError || settingsError) throw new Error("Could not read the current pages or settings.");

  const fileTopicIds = new Set(file.topics.map((r) => r.id));
  const fileImageIds = new Set(file.images.map((r) => r.id));
  const missingTopics = [
    ...new Set(file.articles.map((a) => a.topic_id).filter((id) => !fileTopicIds.has(id))),
  ];
  const missingImages = [
    ...new Set(
      [
        ...file.articles.map((a) => a.cover_image_id),
        ...file.site_settings.flatMap((s) => [s.profile_image_id, s.default_share_image_id]),
      ].filter((id): id is string => !!id && !fileImageIds.has(id)),
    ),
  ];
  const [foundTopics, foundImages] = await Promise.all([
    existingIds(client, "topics", missingTopics),
    existingIds(client, "images", missingImages),
  ]);
  if (missingTopics.some((id) => !foundTopics.has(id)))
    throw new Error("Some articles belong to a topic that is neither in the file nor on the site.");
  if (missingImages.some((id) => !foundImages.has(id)))
    throw new Error("Some pictures used in the file are neither in the file nor on the site.");

  const pageSlugs = new Set((pages ?? []).map((p) => p.slug));
  const summary: RestoreSummary = {
    topics: counts(file.topics.length, topics.length),
    images: counts(file.images.length, images.length),
    articles: counts(file.articles.length, articles.length),
    pages: counts(file.pages.length, file.pages.filter((p) => pageSlugs.has(p.slug)).length),
    settings: counts(
      file.site_settings.length,
      file.site_settings.length && settings?.length ? 1 : 0,
    ),
  };
  return {
    summary,
    before: {
      topics,
      images,
      articles,
      pages: (pages ?? []).filter((p) => file.pages.some((f) => f.slug === p.slug)),
      settings: file.site_settings.length ? (settings ?? []) : [],
    },
  };
}

type Before = Awaited<ReturnType<typeof planRestore>>["before"];

async function writeAll(client: Client, file: BackupFile, onStep: (step: string) => void) {
  onStep("topics");
  for (const part of chunks(file.topics)) {
    const { error } = await client.from("topics").upsert(part, { onConflict: "id" });
    if (error) throw new Error("topics");
  }
  onStep("pictures");
  for (const part of chunks(file.images)) {
    const { error } = await client.from("images").upsert(part, { onConflict: "id" });
    if (error) throw new Error("pictures");
  }
  onStep("articles");
  for (const part of chunks(file.articles)) {
    const rows: Tables["articles"]["Insert"][] = part.map((a) => ({
      ...a,
      body_json: a.body_json as Json,
      body_html: sanitizeArticleHtml(a.body_html),
    }));
    const { error } = await client.from("articles").upsert(rows, { onConflict: "id" });
    if (error) throw new Error("articles");
  }
  onStep("pages");
  if (file.pages.length) {
    const rows: Tables["pages"]["Insert"][] = file.pages.map((p) => ({
      ...p,
      body_json: p.body_json as Json,
      body_html: sanitizeArticleHtml(p.body_html),
    }));
    const { error } = await client.from("pages").upsert(rows, { onConflict: "slug" });
    if (error) throw new Error("pages");
  }
  onStep("settings");
  if (file.site_settings.length) {
    const rows: Tables["site_settings"]["Insert"][] = file.site_settings.map((s) => ({
      ...s,
      social_links: s.social_links as Json,
    }));
    const { error } = await client.from("site_settings").upsert(rows, { onConflict: "id" });
    if (error) throw new Error("settings");
  }
}

/** Best-effort undo: put touched rows back and remove only rows this restore added. */
async function undo(client: Client, file: BackupFile, before: Before, clearedFeatured: string[]) {
  let ok = true;
  const check = (error: unknown) => {
    if (error) ok = false;
  };
  if (before.settings.length)
    check((await client.from("site_settings").upsert(before.settings)).error);
  if (before.pages.length) check((await client.from("pages").upsert(before.pages)).error);

  const had = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
  const addedArticles = file.articles
    .map((a) => a.id)
    .filter((id) => !had(before.articles).has(id));
  for (const part of chunks(addedArticles))
    check((await client.from("articles").delete().in("id", part)).error);
  for (const part of chunks(before.articles.map((a) => ({ ...a, featured: false }))))
    check((await client.from("articles").upsert(part)).error);
  for (const part of chunks(before.articles.filter((a) => a.featured)))
    check((await client.from("articles").update({ featured: true }).eq("id", part[0]!.id)).error);
  for (const id of clearedFeatured)
    check((await client.from("articles").update({ featured: true }).eq("id", id)).error);

  const addedImages = file.images.map((r) => r.id).filter((id) => !had(before.images).has(id));
  for (const part of chunks(addedImages))
    check((await client.from("images").delete().in("id", part)).error);
  for (const part of chunks(before.images)) check((await client.from("images").upsert(part)).error);

  const addedTopics = file.topics.map((r) => r.id).filter((id) => !had(before.topics).has(id));
  for (const part of chunks(addedTopics))
    check((await client.from("topics").delete().in("id", part)).error);
  for (const part of chunks(before.topics)) check((await client.from("topics").upsert(part)).error);
  return ok;
}

/**
 * Merge-only restore. Upserts by id (pages by slug) in the order
 * topics → images → articles → pages → site_settings and never deletes a
 * row that is not in the file. On failure it undoes what it wrote and says so.
 */
export async function runRestore(client: Client, file: BackupFile) {
  await assertOwner(client);
  const { summary, before } = await planRestore(client, file);

  const clearedFeatured: string[] = [];
  if (file.articles.some((a) => a.featured)) {
    const { data, error } = await client
      .from("articles")
      .update({ featured: false })
      .eq("featured", true)
      .select("id");
    if (error) throw new Error("Restore did not start: the featured article could not be cleared.");
    clearedFeatured.push(...(data ?? []).map((r) => r.id));
  }

  let step = "topics";
  try {
    await writeAll(client, file, (s) => (step = s));
  } catch {
    const undone = await undo(client, file, before, clearedFeatured);
    throw new Error(
      undone
        ? `Restore stopped while writing ${step}. Everything it changed was put back; nothing was lost.`
        : `Restore stopped while writing ${step}, and some changes could not be undone. Run the same restore again to finish it.`,
    );
  }
  return summary;
}
