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
export const Route = createFileRoute("/search")({
  validateSearch: (search: { page?: unknown; q?: unknown } & SearchSchemaInput) => ({
    page: safePage(search["page"]),
    q: typeof search["q"] === "string" ? search["q"].slice(0, 300).trim() : "",
  }),
  search: { middlewares: [stripSearchParams({ page: 1, q: "" })] },
  loaderDeps: ({ search }) => ({ page: search.page, q: search.q }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    const data = await context.queryClient.ensureQueryData(readerQuery("search", deps));
    if (data.kind === "search" && isPastLastPage(data.list)) throw notFound();
    return data;
  },
  head: ({ loaderData, match }) =>
    readerHead({
      seo: loaderData?.seo,
      path: "/search",
      page: match.loaderDeps.page,
      title: "Search · Holavia",
      description: "Find a note on food, sleep, mind or movement.",
      noindex: true,
    }),
  component: ReaderListPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function ReaderListPage() {
  const search = Route.useSearch();
  return <ReaderList kind="search" page={search.page} q={search.q} />;
}
