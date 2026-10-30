import { createFileRoute } from "@tanstack/react-router";
import { ReaderList } from "@/components/public/reader-list";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { publicHead, safePage } from "@/lib/public-types";
export const Route = createFileRoute("/topics/")({
  validateSearch: (search) => ({ page: safePage(search["page"]) }),
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, deps, params }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    return context.queryClient.ensureQueryData(readerQuery("topics", deps));
  },
  head: () => publicHead("Topics · Holavia", "Explore Holavia notes by topic.", undefined, false),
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
