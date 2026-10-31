import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Json } from "@/integrations/supabase/types";
import { cleanBodyHtml } from "@/lib/body-html";
import { requireOwner } from "@/lib/require-owner";
import {
  settingsFieldErrors,
  settingsSchema,
  toSettingsRow,
  type SettingsInput,
} from "@/lib/settings-schema";
import { deleteTopic, freeTopicSlug, TOPIC_NAME_MAX } from "@/lib/topic-ops";
import { PAGE_SLUGS } from "@/lib/backup-schema";

/** Topics, pages and settings. Every function: requireOwner + server-side validation. */

const IMAGE_COLUMNS =
  "id, storage_path, alt_text, caption, width, height, widths, bytes, created_at";

export const listTopicsWithCountsFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("topics")
      .select("id, name, slug, sort_order, articles(count)")
      .order("sort_order", { ascending: true });
    if (error) throw new Error("Could not load topics.");
    return (data ?? []).map(({ articles, ...topic }) => ({
      ...topic,
      articleCount: (articles as unknown as { count: number }[])[0]?.count ?? 0,
    }));
  });

const topicName = z
  .string()
  .trim()
  .min(1, "Give the topic a name.")
  .max(TOPIC_NAME_MAX, `Keep the name under ${TOPIC_NAME_MAX} characters.`);

export const createTopicFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(z.object({ name: topicName, slug: z.string().trim().max(80).default("") }))
  .handler(async ({ context, data }) => {
    const slug = await freeTopicSlug(context.supabase, data.slug || data.name);
    const { data: last } = await context.supabase
      .from("topics")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1);
    const { data: row, error } = await context.supabase
      .from("topics")
      .insert({ name: data.name, slug, sort_order: (last?.[0]?.sort_order ?? 0) + 1 })
      .select("id, slug")
      .single();
    if (error) throw new Error("Could not add the topic.");
    return row;
  });

export const updateTopicFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(
    z.object({ id: z.string().uuid(), name: topicName, slug: z.string().trim().max(80) }),
  )
  .handler(async ({ context, data }) => {
    const slug = await freeTopicSlug(context.supabase, data.slug || data.name, data.id);
    const { data: row, error } = await context.supabase
      .from("topics")
      .update({ name: data.name, slug })
      .eq("id", data.id)
      .select("id, name, slug")
      .single();
    if (error) throw new Error("Could not save the topic.");
    return row;
  });

export const moveTopicFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid(), direction: z.enum(["up", "down"]) }))
  .handler(async ({ context, data }) => {
    const { data: rows, error } = await context.supabase
      .from("topics")
      .select("id, sort_order")
      .order("sort_order", { ascending: true });
    if (error || !rows) throw new Error("Could not reorder topics.");
    const index = rows.findIndex((r) => r.id === data.id);
    const target = data.direction === "up" ? index - 1 : index + 1;
    if (index < 0 || target < 0 || target >= rows.length) return { ok: true as const };
    // Renumber the whole list so equal sort_order values can never get stuck.
    const order = rows.map((r) => r.id);
    [order[index], order[target]] = [order[target]!, order[index]!];
    for (const [i, id] of order.entries()) {
      const { error: e } = await context.supabase
        .from("topics")
        .update({ sort_order: i + 1 })
        .eq("id", id);
      if (e) throw new Error("Could not reorder topics.");
    }
    return { ok: true as const };
  });

export const deleteTopicFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    await deleteTopic(context.supabase, data.id);
    return { ok: true as const };
  });

/* Pages */

export const listPagesFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("pages").select("slug, title, updated_at");
    if (error) throw new Error("Could not load pages.");
    return PAGE_SLUGS.flatMap((slug) => data?.filter((p) => p.slug === slug) ?? []);
  });

export const getPageFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .inputValidator(z.object({ slug: z.enum(PAGE_SLUGS) }))
  .handler(async ({ context, data }) => {
    const { data: page, error } = await context.supabase
      .from("pages")
      .select("slug, title, body_json, body_html, updated_at")
      .eq("slug", data.slug)
      .single();
    if (error) throw new Error("Page not found.");
    return page;
  });

export const savePageFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator(
    z.object({
      slug: z.enum(PAGE_SLUGS),
      title: z.string().trim().min(1, "Please give the page a title.").max(200),
      bodyJson: z.record(z.string(), z.unknown()),
      bodyHtml: z.string().max(2_000_000),
    }),
  )
  .handler(async ({ context, data }) => {
    const html = await cleanBodyHtml(context.supabase, data.bodyHtml, data.bodyJson);
    const { data: row, error } = await context.supabase
      .from("pages")
      .update({ title: data.title, body_json: data.bodyJson as Json, body_html: html })
      .eq("slug", data.slug)
      .select("updated_at")
      .single();
    if (error) throw new Error("Could not save the page.");
    return row;
  });

/* Settings */

export const getSettingsFn = createServerFn({ method: "GET" })
  .middleware([requireOwner])
  .handler(async ({ context }) => {
    const { data: row, error } = await context.supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw new Error("Could not load settings.");
    const ids = [row?.profile_image_id, row?.default_share_image_id].filter(
      (id): id is string => !!id,
    );
    const { data: images } = ids.length
      ? await context.supabase.from("images").select(IMAGE_COLUMNS).in("id", ids)
      : { data: [] };
    const find = (id: string | null | undefined) => images?.find((i) => i.id === id) ?? null;
    return {
      row,
      profile: find(row?.profile_image_id),
      share: find(row?.default_share_image_id),
    };
  });

export const saveSettingsFn = createServerFn({ method: "POST" })
  .middleware([requireOwner])
  .inputValidator((input: SettingsInput) => input)
  .handler(async ({ context, data }) => {
    const parsed = settingsSchema.safeParse(data);
    if (!parsed.success) return { ok: false as const, errors: settingsFieldErrors(parsed.error) };
    const ids = [parsed.data.profileImageId, parsed.data.shareImageId].filter(
      (id): id is string => !!id,
    );
    if (ids.length) {
      const { data: images, error } = await context.supabase
        .from("images")
        .select("id, alt_text")
        .in("id", ids);
      if (error) throw new Error("Could not check the pictures.");
      for (const id of ids) {
        const image = images?.find((i) => i.id === id);
        if (!image || !image.alt_text.trim()) {
          const key = id === parsed.data.profileImageId ? "profileImageId" : "shareImageId";
          return { ok: false as const, errors: { [key]: "This picture needs alt text first." } };
        }
      }
    }
    const { error } = await context.supabase
      .from("site_settings")
      .upsert({ id: 1, ...toSettingsRow(parsed.data) }, { onConflict: "id" });
    if (error) throw new Error("Could not save settings.");
    return { ok: true as const };
  });
