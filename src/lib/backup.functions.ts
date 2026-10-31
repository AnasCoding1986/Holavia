import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { validateBackup } from "@/lib/backup-schema";
import { requireOwner } from "@/lib/require-owner";
import { planRestore, runRestore } from "@/lib/restore";

/** Backup and restore. All owner-only; restore is merge-only and never deletes. */

const PAGE = 1000;

export const backupStatusFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("site_settings")
      .select("last_backup_at")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw new Error("Could not load the backup status.");
    return { lastBackupAt: data?.last_backup_at ?? null };
  });

/** Every row of the five content tables, read in pages of 1000. */
export const exportBackupFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const sb = context.supabase;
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
    const [site_settings, topics, pages, images, articles] = await Promise.all([
      all((f, t) => sb.from("site_settings").select("*").order("id").range(f, t)),
      all((f, t) => sb.from("topics").select("*").order("sort_order").order("id").range(f, t)),
      all((f, t) => sb.from("pages").select("*").order("slug").range(f, t)),
      all((f, t) =>
        sb
          .from("images")
          .select("id, storage_path, alt_text, caption, width, height, widths, bytes, created_at")
          .order("created_at")
          .order("id")
          .range(f, t),
      ),
      all((f, t) =>
        sb
          .from("articles")
          .select(
            "id, title, slug, excerpt, body_json, body_html, body_text, status, topic_id, cover_image_id, featured, published_at, reading_time_minutes, created_at, updated_at",
          )
          .order("created_at")
          .order("id")
          .range(f, t),
      ),
    ]);
    return { site_settings, topics, pages, images, articles };
  });

export const markBackupFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const now = new Date().toISOString();
    const { error } = await context.supabase
      .from("site_settings")
      .update({ last_backup_at: now })
      .eq("id", 1);
    if (error) throw new Error("The backup downloaded, but its date could not be recorded.");
    return { lastBackupAt: now };
  });

export const previewRestoreFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator((input: { file: unknown }) => input)
  .handler(async ({ context, data }) => {
    const parsed = validateBackup(data.file);
    if (!parsed.ok) return { ok: false as const, error: parsed.error };
    try {
      const { summary } = await planRestore(context.supabase, parsed.file);
      return { ok: true as const, summary };
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error ? error.message : "Unknown error.",
      };
    }
  });

export const restoreBackupFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator((input: { file: unknown; confirm: string }) => ({
    file: input.file,
    confirm: z.literal("RESTORE").parse(input.confirm),
  }))
  .handler(async ({ context, data }) => {
    const parsed = validateBackup(data.file);
    if (!parsed.ok) return { ok: false as const, error: parsed.error };
    try {
      const summary = await runRestore(context.supabase, parsed.file);
      return { ok: true as const, summary };
    } catch (error) {
      return {
        ok: false as const,
        error: error instanceof Error ? error.message : "Unknown error.",
      };
    }
  });
