import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

import { findImageUsage } from "@/lib/image-usage";
import { IMAGES_BUCKET, STORAGE_PATH_RE, VARIANT_WIDTHS } from "@/lib/media";
import { requireOwner } from "@/lib/require-owner";

export const IMAGES_PAGE_SIZE = 24;

const IMAGE_COLUMNS =
  "id, storage_path, alt_text, caption, width, height, widths, bytes, created_at";

/** Every function is guarded by requireOwner; RLS stays the real protection. */

export const listImagesFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .inputValidator(z.object({ page: z.number().int().min(1).default(1) }))
  .handler(async ({ context, data }) => {
    const from = (data.page - 1) * IMAGES_PAGE_SIZE;
    const {
      data: rows,
      count,
      error,
    } = await context.supabase
      .from("images")
      .select(IMAGE_COLUMNS, { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, from + IMAGES_PAGE_SIZE - 1);
    if (error) throw new Error("Could not load pictures.");
    return { rows: rows ?? [], total: count ?? 0, pageSize: IMAGES_PAGE_SIZE };
  });

export const getImageFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("images")
      .select(IMAGE_COLUMNS)
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error("Could not load the picture.");
    return row;
  });

const text = (max: number) => z.string().trim().max(max);

const createInput = z
  .object({
    storagePath: z.string().regex(STORAGE_PATH_RE, "Invalid storage path."),
    width: z.number().int().min(1).max(1600),
    height: z.number().int().min(1).max(20000),
    widths: z.array(z.number().int().min(1).max(1600)).min(1).max(VARIANT_WIDTHS.length),
    bytes: z
      .number()
      .int()
      .min(1)
      .max(3 * 3 * 1024 * 1024),
    altText: text(300),
    caption: text(300),
  })
  .refine((d) => d.widths.every((w, i) => i === 0 || w > d.widths[i - 1]!), {
    message: "Widths must be ascending.",
  })
  .refine((d) => d.widths[d.widths.length - 1] === d.width, {
    message: "Width must match the largest variant.",
  });

export const createImageFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(createInput)
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("images")
      .insert({
        storage_path: data.storagePath,
        width: data.width,
        height: data.height,
        widths: data.widths,
        bytes: data.bytes,
        alt_text: data.altText,
        caption: data.caption || null,
      })
      .select(IMAGE_COLUMNS)
      .single();
    if (error) throw new Error("Could not save the picture.");
    return row;
  });

export const updateImageFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid(), altText: text(300), caption: text(300) }))
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("images")
      .update({ alt_text: data.altText, caption: data.caption || null })
      .eq("id", data.id)
      .select(IMAGE_COLUMNS)
      .single();
    if (error) throw new Error("Could not update the picture.");
    return row;
  });

async function usageOf(supabase: SupabaseClient<Database>, id: string) {
  const { data: image, error } = await supabase
    .from("images")
    .select("id, storage_path, widths")
    .eq("id", id)
    .single();
  if (error) throw new Error("Picture not found.");
  const [articles, settings] = await Promise.all([
    supabase
      .from("articles")
      .select("id, title, cover_image_id, body_html")
      .or(`cover_image_id.eq.${image.id},body_html.ilike.*/media/${image.storage_path}/*`),
    supabase
      .from("site_settings")
      .select("profile_image_id, default_share_image_id")
      .eq("id", 1)
      .maybeSingle(),
  ]);
  if (articles.error || settings.error)
    throw new Error("Could not check where the picture is used.");
  return { image, uses: findImageUsage(image, articles.data ?? [], settings.data) };
}

export const imageUsageFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { uses } = await usageOf(context.supabase, data.id);
    return uses;
  });

/** Deletes all variant files and the row — only when the picture is unused. */
export const deleteImageFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { image, uses } = await usageOf(context.supabase, data.id);
    if (uses.length) {
      return { ok: false as const, uses };
    }
    const files = image.widths.map((w) => `${image.storage_path}/${w}.webp`);
    if (files.length) {
      const { error: storageError } = await context.supabase.storage
        .from(IMAGES_BUCKET)
        .remove(files);
      if (storageError) throw new Error("Could not remove the picture files.");
    }
    const { error } = await context.supabase.from("images").delete().eq("id", data.id);
    if (error) throw new Error("Could not delete the picture.");
    return { ok: true as const, uses: [] };
  });
