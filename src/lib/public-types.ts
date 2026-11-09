import type { Tables } from "@/integrations/supabase/types";
import { SOCIAL_LABELS, whatsappDigits, whatsappUrl } from "@/lib/settings-schema";

export type PublicImage = Pick<
  Tables<"images">,
  "storage_path" | "widths" | "width" | "height" | "alt_text"
> & { share_width?: number | null };
export type PublicTopic = Pick<Tables<"topics">, "id" | "name" | "slug" | "sort_order">;
export type PublicSettings = Pick<
  Tables<"site_settings">,
  "blog_title" | "tagline" | "home_welcome" | "footer_text" | "contact_email" | "social_links"
> & { profile: PublicImage | null };
export type PublicCard = Pick<
  Tables<"articles">,
  "id" | "slug" | "title" | "excerpt" | "published_at" | "reading_time_minutes" | "topic_id"
> & { topic: PublicTopic | null; cover: PublicImage | null };
export type PublicList = { rows: PublicCard[]; total: number; page: number; pageSize: number };
export type PublicArticle = PublicCard & {
  body_html: string;
  toc: { id: string; text: string }[];
  updated_at: string;
  meta_description: string;
  word_count?: number;
};

export const PUBLIC_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=86400";
export function safePage(value: unknown) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? Math.min(page, 10000) : 1;
}
/** A requested page after the last one (page 1 is always valid, even when empty). */
export function isPastLastPage(list: { page: number; rows: unknown[] }) {
  return list.page > 1 && list.rows.length === 0;
}
export function showUpdatedDate(published: string | null, updated: string) {
  return published !== null && Date.parse(updated) - Date.parse(published) > 3600000;
}
export function englishDate(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(value))
    : "";
}
export function socialLinks(value: PublicSettings["social_links"]) {
  const entries = Array.isArray(value)
    ? value.flatMap((item) =>
        typeof item === "object" &&
        item !== null &&
        !Array.isArray(item) &&
        typeof item["url"] === "string"
          ? [[String(item["label"] ?? item["name"] ?? "Social"), item["url"]]]
          : [],
      )
    : typeof value === "object" && value !== null
      ? Object.entries(value).map(([key, url]): [string, unknown] => {
          const label = SOCIAL_LABELS[key as keyof typeof SOCIAL_LABELS] ?? key;
          if (key !== "whatsapp" || typeof url !== "string") return [label, url];
          const digits = whatsappDigits(url);
          return [label, digits ? whatsappUrl(digits) : null];
        })
      : [];
  return entries.flatMap(([label, url]) => {
    if (typeof url !== "string") return [];
    try {
      const parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.protocol === "http:" ? [{ label, url }] : [];
    } catch {
      return [];
    }
  });
}
