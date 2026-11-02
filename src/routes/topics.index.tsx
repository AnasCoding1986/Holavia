import { createFileRoute, stripSearchParams, type SearchSchemaInput } from "@tanstack/react-router";
import { ReaderList } from "@/components/public/reader-list";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { safePage } from "@/lib/public-types";
import { readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/topics/")({
  validateSearch: (search: { page?: unknown } & SearchSchemaInput) => ({
    page: safePage(search.page),
  }),
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    return context.queryClient.ensureQueryData(readerQuery("topics", deps));
  },
  head: ({ loaderData, match }) =>
    readerHead({
      seo: loaderData?.seo,
      path: "/topics",
      page: match.loaderDeps.page,
      title: "Topics · Holavia",
      description: "Explore Holavia notes by topic.",
    }),
  component: ReaderListPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function ReaderListPage() {
  const search = Route.useSearch();
  return <ReaderList kind="topics" page={search.page} />;
}
