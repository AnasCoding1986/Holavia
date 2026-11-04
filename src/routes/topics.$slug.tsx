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
import { breadcrumbLd, readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/topics/$slug")({
  validateSearch: (search: { page?: unknown } & SearchSchemaInput) => ({
    page: safePage(search.page),
  }),
  search: { middlewares: [stripSearchParams({ page: 1 })] },
  loaderDeps: ({ search }) => ({ page: search.page }),
  loader: async ({ context, deps, params }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    const data = await context.queryClient.ensureQueryData(
      readerQuery("topic", { ...deps, slug: params.slug }),
    );
    if (data.kind === "topic" && data.list && isPastLastPage(data.list)) throw notFound();
    return data;
  },
  head: ({ loaderData, match, params }) =>
    readerHead({
      seo: loaderData?.seo,
      path: `/topics/${encodeURIComponent(params.slug)}`,
      page: match.loaderDeps.page,
      title:
        loaderData?.kind === "topic"
          ? `${loaderData.topic.name} · Holavia`
          : "Unavailable · Holavia",
      description:
        loaderData?.kind === "topic"
          ? `Holavia notes on ${loaderData.topic.name.toLowerCase()}.`
          : "Notes from this Holavia topic.",
      ...(loaderData?.kind === "topic"
        ? {
            jsonLd: (seo) => [
              breadcrumbLd(seo, [
                { name: "Home", path: "/" },
                {
                  name: loaderData.topic.name,
                  path: `/topics/${encodeURIComponent(loaderData.topic.slug)}`,
                },
              ]),
            ],
          }
        : {}),
    }),
  component: ReaderListPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function ReaderListPage() {
  const search = Route.useSearch();
  return <ReaderList kind="topic" page={search.page} slug={Route.useParams().slug} />;
}
