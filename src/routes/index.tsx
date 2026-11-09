import { createFileRoute, stripSearchParams, type SearchSchemaInput } from "@tanstack/react-router";
import { ReaderHome } from "@/components/public/reader-home";
import { ReaderError, ReaderNotFound, ReaderPending } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { safePage } from "@/lib/public-types";
import { readerHead, websiteLd, organizationLd } from "@/lib/public-seo";

export const Route = createFileRoute("/")({
  validateSearch: (search: { page?: unknown } & SearchSchemaInput) => ({
    page: safePage(search.page),
  }),
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, deps }) => {
    const [, home] = await Promise.all([
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(readerQuery("home", deps)),
    ]);
    return home;
  },
  head: ({ loaderData, match }) =>
    readerHead({
      seo: loaderData?.seo,
      path: "/",
      page: match.loaderDeps.page,
      title: `Holavia — ${loaderData?.seo.tagline?.trim() || "Body, mind and soul"}`,
      description: "Calm, practical notes on body, mind and soul.",
      jsonLd: (seo) => [websiteLd(seo), organizationLd(seo)],
    }),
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
