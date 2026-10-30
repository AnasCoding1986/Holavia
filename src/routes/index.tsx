import { createFileRoute, stripSearchParams, type SearchSchemaInput } from "@tanstack/react-router";
import { ReaderHome } from "@/components/public/reader-home";
import { ReaderError, ReaderNotFound, ReaderPending } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { publicHead, safePage } from "@/lib/public-types";

export const Route = createFileRoute("/")({
  validateSearch: (search: { page?: unknown } & SearchSchemaInput) => ({
    page: safePage(search.page),
  }),
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    return context.queryClient.ensureQueryData(readerQuery("home", deps));
  },
  head: () =>
    publicHead(
      "Holavia — Food, sleep, mind and movement",
      "Calm, practical notes on food, sleep, mind and movement.",
    ),
  component: HomePage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function HomePage() {
  const { page } = Route.useSearch();
  return <ReaderHome page={page} />;
}
