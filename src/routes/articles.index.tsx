import {
  createFileRoute,
  notFound,
  stripSearchParams,
  type SearchSchemaInput,
} from "@tanstack/react-router";
import { ReaderList } from "@/components/public/reader-list";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { isPastLastPage, safePage } from "@/lib/public-types";
import { readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/articles/")({
  validateSearch: (search: { page?: unknown } & SearchSchemaInput) => ({
    page: safePage(search.page),
  }),
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    const data = await context.queryClient.ensureQueryData(readerQuery("articles", deps));
    if (data.kind === "articles" && isPastLastPage(data.list)) throw notFound();
    return data;
  },
  head: ({ loaderData, match }) =>
    readerHead({
      seo: loaderData?.seo,
      path: "/articles",
      page: match.loaderDeps.page,
      title: "Articles · Holavia",
      description: "Notes on food, sleep, mind and movement.",
    }),
  component: ReaderListPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function ReaderListPage() {
  const search = Route.useSearch();
  return <ReaderList kind="articles" page={search.page} />;
}
