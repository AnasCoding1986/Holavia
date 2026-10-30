import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Copy, ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "./reader-button";
import { Picture } from "@/components/picture";
import { readerQuery } from "@/lib/public-query";
import { englishDate, showUpdatedDate } from "@/lib/public-types";
import { resolveMediaHtml } from "@/lib/media";
import { ReaderGrid } from "./reader-common";

export function ReaderArticle({ slug }: { slug: string }) {
  const { data } = useSuspenseQuery(readerQuery("article", { slug }));
  const [browserUrl, setUrl] = useState("");
  useEffect(() => {
    setUrl(window.location.origin + `/articles/${encodeURIComponent(slug)}`);
  }, [slug]);
  if (data.kind !== "article") return null;
  const url = browserUrl || `${data.origin}/articles/${encodeURIComponent(slug)}`;
  const { article } = data;
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
      <article>
        <div className="mx-auto max-w-3xl">
          {article.topic && (
            <Link
              to="/topics/$slug"
              params={{ slug: article.topic.slug }}
              className="inline-flex min-h-11 items-center text-terracotta-text"
            >
              {article.topic.name}
            </Link>
          )}
          <h1 className="mt-4 break-words text-h1">{article.title}</h1>
          <p className="mt-6 flex flex-wrap gap-2 text-sm text-muted-foreground">
            <time dateTime={article.published_at ?? undefined}>
              {englishDate(article.published_at)}
            </time>
            <span aria-hidden="true">·</span>
            <span>{article.reading_time_minutes} min read</span>
          </p>
          {showUpdatedDate(article.published_at, article.updated_at) && (
            <p className="mt-2 text-sm text-muted-foreground">
              Last updated{" "}
              <time dateTime={article.updated_at}>{englishDate(article.updated_at)}</time>
            </p>
          )}
        </div>
        {article.cover && (
          <div className="mt-8 aspect-[16/9] overflow-hidden rounded-lg">
            <Picture
              {...article.cover}
              storagePath={article.cover.storage_path}
              alt={article.cover.alt_text}
              priority
              sizes="(min-width: 1152px) 1152px, 100vw"
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div
          className="prose-article mx-auto mt-12 break-words"
          dangerouslySetInnerHTML={{ __html: resolveMediaHtml(article.body_html) }}
        />
        <div className="mx-auto mt-8 max-w-3xl border-t border-border pt-8">
          <div aria-label="Share article" className="flex flex-wrap items-center gap-2">
            <span className="mr-4 text-sm text-muted-foreground">Share this note</span>
            <Button
              variant="outline"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  toast.success("Link copied");
                } catch {
                  toast.error("Couldn't copy the link. Please copy it from your address bar.");
                }
              }}
            >
              <Copy />
              Copy link
            </Button>
            <Button asChild variant="ghost">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(article.title + " " + (url || `/articles/${slug}`))}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp
              </a>
            </Button>
            <Button asChild variant="ghost">
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url || `/articles/${slug}`)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Facebook
              </a>
            </Button>
          </div>
          <aside className="mt-8 border-l-2 border-sage bg-secondary/30 p-6">
            <p className="text-sm">
              This article shares personal experience and general information. It is not medical
              advice. Please talk to a qualified professional about your own health.
            </p>
            <Button asChild variant="link" className="mt-2 px-0">
              <Link to="/health-note">
                Health note
                <ArrowRight />
              </Link>
            </Button>
          </aside>
          <nav
            aria-label="Article navigation"
            className="mt-8 grid gap-8 border-y border-border py-8 sm:grid-cols-2"
          >
            {data.previous ? (
              <Link to="/articles/$slug" params={{ slug: data.previous.slug }} className="min-h-11">
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <ArrowLeft className="size-4" />
                  Previous
                </span>
                <span className="mt-2 block font-serif">{data.previous.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {data.next && (
              <Link
                to="/articles/$slug"
                params={{ slug: data.next.slug }}
                className="min-h-11 sm:text-right"
              >
                <span className="flex items-center gap-2 text-sm text-muted-foreground sm:justify-end">
                  Next
                  <ArrowRight className="size-4" />
                </span>
                <span className="mt-2 block font-serif">{data.next.title}</span>
              </Link>
            )}
          </nav>
          <Button asChild variant="link" className="mt-4 px-0">
            <Link to="/articles">
              <ArrowLeft />
              Back to articles
            </Link>
          </Button>
        </div>
      </article>
      {data.related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-8 text-h2">More in {article.topic?.name ?? "this topic"}</h2>
          <ReaderGrid rows={data.related} />
        </section>
      )}
    </div>
  );
}
