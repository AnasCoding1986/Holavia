import { queryOptions } from "@tanstack/react-query";
import { publicReaderFn, publicSettingsFn } from "@/lib/public.functions";

export const settingsQuery = queryOptions({
  queryKey: ["public", "settings"],
  queryFn: () => publicSettingsFn(),
  staleTime: 300000,
});
export function readerQuery(
  kind: "home" | "articles" | "article" | "topics" | "topic" | "search" | "page" | "discovery",
  options: { slug?: string; q?: string; page?: number } = {},
) {
  const data = { kind, slug: options.slug ?? "", q: options.q ?? "", page: options.page ?? 1 };
  return queryOptions({
    queryKey: ["public", data],
    queryFn: () => publicReaderFn({ data }),
    staleTime: 300000,
  });
}
