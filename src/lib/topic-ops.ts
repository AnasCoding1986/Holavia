import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { slugify, uniqueSlug } from "@/lib/slug";

type Client = SupabaseClient<Database>;

export const TOPIC_NAME_MAX = 40;

/** Null when the topic can be deleted, otherwise the friendly reason. */
export function topicDeleteBlock(articleCount: number): string | null {
  if (articleCount <= 0) return null;
  return `Move its ${articleCount} ${articleCount === 1 ? "article" : "articles"} to another topic first.`;
}

/** A gentle hint, never a block. */
export function topicCountHint(count: number): string | null {
  if (count < 3) return "Most readers find 3 to 6 topics easiest to browse.";
  if (count > 6) return "More than 6 topics can feel busy. Consider merging a few.";
  return null;
}

/** Free slug for a topic: base, base-2, base-3 … ignoring the topic itself. */
export async function freeTopicSlug(client: Client, wanted: string, excludeId?: string) {
  const base = slugify(wanted);
  let query = client.from("topics").select("slug").or(`slug.eq.${base},slug.like.${base}-%`);
  if (excludeId) query = query.neq("id", excludeId);
  const { data, error } = await query;
  if (error) throw new Error("Could not check the topic link.");
  return uniqueSlug(
    base,
    (data ?? []).map((row) => row.slug),
  );
}

export async function deleteTopic(client: Client, id: string) {
  const { count, error } = await client
    .from("articles")
    .select("id", { count: "exact", head: true })
    .eq("topic_id", id);
  if (error) throw new Error("Could not check the topic's articles.");
  const block = topicDeleteBlock(count ?? 0);
  if (block) throw new Error(block);
  const { error: deleteError } = await client.from("topics").delete().eq("id", id);
  if (deleteError) throw new Error("Could not delete the topic.");
}
