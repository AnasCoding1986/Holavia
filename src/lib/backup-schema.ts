import { z } from "zod";

import { STORAGE_PATH_RE } from "@/lib/media";

export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_MAX_BYTES = 20 * 1024 * 1024;
export const PAGE_SLUGS = ["about", "contact", "health-note", "privacy"] as const;

const uuid = z.string().uuid();
const stamp = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "Not a valid date.");
const json = z.record(z.string(), z.unknown());

const topic = z.object({
  id: uuid,
  name: z.string().trim().min(1).max(100),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  sort_order: z.number().int(),
  created_at: stamp,
});
const image = z.object({
  id: uuid,
  storage_path: z.string().regex(STORAGE_PATH_RE),
  alt_text: z.string().max(500),
  caption: z.string().max(1000).nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  widths: z.array(z.number().int().positive()).max(10),
  bytes: z.number().int().nonnegative().nullable(),
  created_at: stamp,
});
const article = z.object({
  id: uuid,
  title: z.string().min(1).max(200),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().max(200).nullable(),
  body_json: json,
  body_html: z.string(),
  body_text: z.string(),
  status: z.enum(["draft", "published"]),
  topic_id: uuid,
  cover_image_id: uuid.nullable(),
  featured: z.boolean(),
  published_at: stamp.nullable(),
  reading_time_minutes: z.number().int().positive(),
  created_at: stamp,
  updated_at: stamp,
});
const page = z.object({
  slug: z.enum(PAGE_SLUGS),
  title: z.string().min(1).max(200),
  body_json: json,
  body_html: z.string(),
  updated_at: stamp,
});
const settings = z.object({
  id: z.literal(1),
  blog_title: z.string().min(1).max(60),
  tagline: z.string().max(140).nullable(),
  home_welcome: z.string().max(120).nullable(),
  footer_text: z.string().max(200).nullable(),
  social_links: z.union([json, z.array(z.unknown())]),
  contact_email: z.string().max(254).nullable(),
  profile_image_id: uuid.nullable(),
  default_share_image_id: uuid.nullable(),
  last_backup_at: stamp.nullable(),
  updated_at: stamp,
});

/** Full backup file. Unknown keys (such as image urls) are stripped. */
export const backupSchema = z
  .object({
    format_version: z.literal(BACKUP_FORMAT_VERSION),
    exported_at: stamp,
    site_settings: z.array(settings).max(1),
    topics: z.array(topic),
    pages: z.array(page).max(PAGE_SLUGS.length),
    images: z.array(image),
    articles: z.array(article),
  })
  .superRefine((file, ctx) => {
    const featured = file.articles.filter((a) => a.featured);
    if (featured.length > 1)
      ctx.addIssue({ code: "custom", message: "More than one article is featured." });
    if (featured.some((a) => a.status !== "published"))
      ctx.addIssue({ code: "custom", message: "A featured article must be published." });
    for (const [name, rows] of [
      ["topics", file.topics.map((r) => r.id)],
      ["images", file.images.map((r) => r.id)],
      ["articles", file.articles.map((r) => r.id)],
      ["pages", file.pages.map((r) => r.slug)],
      ["topic links", file.topics.map((r) => r.slug)],
      ["article links", file.articles.map((r) => r.slug)],
    ] as const) {
      if (new Set(rows).size !== rows.length)
        ctx.addIssue({ code: "custom", message: `The file repeats some ${name}.` });
    }
  });

export type BackupFile = z.infer<typeof backupSchema>;

/** Parse raw file text. Returns a readable reason instead of throwing. */
export function parseBackupText(
  text: string,
): { ok: true; file: BackupFile } | { ok: false; error: string } {
  if (new TextEncoder().encode(text).length > BACKUP_MAX_BYTES)
    return { ok: false, error: "This file is larger than 20 MB." };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: "This file is not valid JSON." };
  }
  return validateBackup(raw);
}

export function validateBackup(
  raw: unknown,
): { ok: true; file: BackupFile } | { ok: false; error: string } {
  const result = backupSchema.safeParse(raw);
  if (result.success) return { ok: true, file: result.data };
  const issue = result.error.issues[0];
  const where = issue?.path.length ? ` (at ${issue.path.join(".")})` : "";
  return {
    ok: false,
    error: `This is not a valid Holavia backup: ${issue?.message ?? "unknown problem"}${where}.`,
  };
}

export function backupFileName(date: Date) {
  return `holavia-backup-${date.toISOString().slice(0, 10)}.json`;
}

/** The overview reminder shows when there is no backup or it is older than 30 days. */
export function backupIsDue(lastBackupAt: string | null, now: Date) {
  if (!lastBackupAt) return true;
  return now.getTime() - Date.parse(lastBackupAt) > 30 * 24 * 60 * 60 * 1000;
}
