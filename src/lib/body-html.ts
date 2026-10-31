import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";
import { collectFigures, rebuildFigures, type FigureImage } from "@/lib/article-figures";
import { sanitizeArticleHtml } from "@/lib/sanitize-article";

/** Same server-side figure building and sanitizing the article editor uses. */
export async function cleanBodyHtml(
  client: SupabaseClient<Database>,
  html: string,
  json: Record<string, unknown>,
): Promise<string> {
  const ids = [...new Set(collectFigures(json).map((f) => f.imageId))].filter(
    (id) => z.string().uuid().safeParse(id).success,
  );
  const images = new Map<string, FigureImage>();
  if (ids.length) {
    const { data, error } = await client
      .from("images")
      .select("id, storage_path, widths, width, height, alt_text")
      .in("id", ids);
    if (error) throw new Error("Could not load the page's pictures.");
    for (const row of data ?? []) images.set(row.id, row);
  }
  return sanitizeArticleHtml(rebuildFigures(html, json, images));
}
