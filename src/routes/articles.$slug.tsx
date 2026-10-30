import { createFileRoute } from "@tanstack/react-router";
import { ReaderArticle } from "@/components/public/reader-article";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { publicHead } from "@/lib/public-types";
import { resolveMediaUrl, mediaPath, defaultWidth } from "@/lib/media";
export const Route = createFileRoute("/articles/$slug")({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    return context.queryClient.ensureQueryData(readerQuery("article", { slug: params.slug }));
  },
  head: ({ loaderData }) => {
    const article = loaderData?.kind === "article" ? loaderData.article : null;
    return publicHead(
      article ? `${article.title} · Holavia` : "Unavailable · Holavia",
      article?.excerpt || "A Holavia note on everyday wellbeing.",
      article?.cover
        ? resolveMediaUrl(mediaPath(article.cover.storage_path, defaultWidth(article.cover.widths)))
        : undefined,
    );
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
