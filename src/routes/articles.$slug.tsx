import { createFileRoute } from "@tanstack/react-router";
import { ReaderArticle } from "@/components/public/reader-article";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/articles/$slug")({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    return context.queryClient.ensureQueryData(readerQuery("article", { slug: params.slug }));
  },
  head: ({ loaderData, params }) => {
    const article = loaderData?.kind === "article" ? loaderData.article : null;
    return readerHead({
      seo: loaderData?.seo,
      path: `/articles/${encodeURIComponent(params.slug)}`,
      title: article ? `${article.title} · Holavia` : "Unavailable · Holavia",
      description: article?.meta_description || "A Holavia note on everyday wellbeing.",
      article,
    });
  },
  component: ArticleReaderPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function ArticleReaderPage() {
  return <ReaderArticle slug={Route.useParams().slug} />;
}
