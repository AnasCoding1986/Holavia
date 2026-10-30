import { createFileRoute, stripSearchParams, type SearchSchemaInput } from "@tanstack/react-router";
import { ReaderList } from "@/components/public/reader-list";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { publicHead, safePage } from "@/lib/public-types";
export const Route = createFileRoute("/search")({
  validateSearch: (search: { page?: unknown; q?: unknown } & SearchSchemaInput) => ({
    page: safePage(search["page"]),
    q: typeof search["q"] === "string" ? search["q"].slice(0, 300).trim() : "",
  }),
  search: { middlewares: [stripSearchParams({ page: 1, q: "" })] },
  loaderDeps: ({ search }) => ({ page: search.page, q: search.q }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    return context.queryClient.ensureQueryData(readerQuery("search", deps));
  },
  head: () =>
    publicHead(
      "Search · Holavia",
      "Find a note on food, sleep, mind or movement.",
      undefined,
      true,
    ),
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
