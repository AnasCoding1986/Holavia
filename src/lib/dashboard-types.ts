import type { Tables } from "@/integrations/supabase/types";

export type ArticleRow = Pick<
  Tables<"articles">,
  | "id"
  | "title"
  | "slug"
  | "status"
  | "featured"
  | "excerpt"
  | "body_html"
  | "topic_id"
  | "published_at"
  | "updated_at"
  | "reading_time_minutes"
>;

export type TopicRow = Tables<"topics">;
