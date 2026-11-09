import { createFileRoute } from "@tanstack/react-router";
import { ReaderArticle } from "@/components/public/reader-article";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { articleLd, readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/articles/$slug")({
  loader: async ({ context, params }) => {
    const [, article] = await Promise.all([
      context.queryClient.ensureQueryData(settingsQuery),
      context.queryClient.ensureQueryData(readerQuery("article", { slug: params.slug })),
    ]);
    return article;
  },
  head: ({ loaderData, params }) => {
    const article = loaderData?.kind === "article" ? loaderData.article : null;
    const description = article?.meta_description || "A Holavia note on everyday wellbeing.";
    return readerHead({
      seo: loaderData?.seo,
      path: `/articles/${encodeURIComponent(params.slug)}`,
      title: article ? `${article.title} · Holavia` : "Unavailable · Holavia",
      description,
      article,
      ...(article ? { jsonLd: (seo, url) => articleLd(seo, url, article, description) } : {}),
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
