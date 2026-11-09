import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Copy, ArrowLeft, ArrowRight, ChevronRight, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "./reader-button";
import { Picture } from "@/components/picture";
import { readerQuery } from "@/lib/public-query";
import { englishDate, showUpdatedDate } from "@/lib/public-types";
import { resolveMediaHtml } from "@/lib/media";
import { ReaderGrid } from "./reader-common";

/** 2px reading progress bar; fixed and transform-only, so it never shifts layout. */
function ReadingProgress() {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      if (bar.current)
        bar.current.style.transform = `scaleX(${max > 0 ? Math.min(1, el.scrollTop / max) : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div
      ref={bar}
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 origin-left scale-x-0 bg-primary motion-reduce:hidden"
    />
  );
}

function TocList({ toc }: { toc: { id: string; text: string }[] }) {
  return (
    <ol className="space-y-1 text-sm">
      {toc.map((item) => (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            className="flex min-h-11 items-center text-muted-foreground hover:text-foreground"
          >
            {item.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

const NEW_TAB = <span className="sr-only"> (opens in a new tab)</span>;

export function ReaderArticle({ slug }: { slug: string }) {
  const { data } = useSuspenseQuery(readerQuery("article", { slug }));
  const [browserUrl, setUrl] = useState("");
  const [copied, setCopied] = useState("");
  useEffect(() => {
    setUrl(window.location.origin + `/articles/${encodeURIComponent(slug)}`);
  }, [slug]);
  if (data.kind !== "article") return null;
  const url = browserUrl || `${data.origin}/articles/${encodeURIComponent(slug)}`;
  const { article } = data;
  const toc = article.toc ?? [];
  const nextRead = data.next ?? data.previous;
  const nextCard = nextRead ? data.related.find((r) => r.slug === nextRead.slug) : undefined;
  const related = data.related.filter((r) => r.slug !== nextRead?.slug);
  return (
    <div className="reader-article mx-auto max-w-6xl px-4 py-12 sm:px-8">
      <ReadingProgress />
      <article>
        <div className="mx-auto max-w-3xl">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="inline-flex min-h-11 items-center hover:text-foreground">
                  Home
                </Link>
              </li>
              {article.topic && (
                <>
                  <li aria-hidden="true">
                    <ChevronRight className="size-4" />
                  </li>
                  <li>
                    <Link
                      to="/topics/$slug"
                      params={{ slug: article.topic.slug }}
                      className="inline-flex min-h-11 items-center text-terracotta-text"
                    >
                      {article.topic.name}
                    </Link>
                  </li>
                </>
              )}
            </ol>
          </nav>
          <h1 className="mt-2 break-words text-h1">{article.title}</h1>
          <div className="mt-6 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <time dateTime={article.published_at ?? undefined}>
              {englishDate(article.published_at)}
            </time>
            <span aria-hidden="true">·</span>
            <span>{article.reading_time_minutes} min read</span>
            {showUpdatedDate(article.published_at, article.updated_at) && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-foreground">
                  Last updated{" "}
                  <time dateTime={article.updated_at}>{englishDate(article.updated_at)}</time>
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <Link
              to="/health-note"
              className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
            >
              Health note
            </Link>
          </div>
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
          className={
            toc.length
              ? "mt-12 xl:grid xl:grid-cols-[14rem_minmax(0,65ch)_14rem] xl:justify-center xl:gap-12"
              : "mt-12"
          }
        >
          {toc.length > 0 && (
            <>
              <details className="mx-auto mb-8 max-w-[65ch] rounded-lg border border-border px-4 xl:hidden">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between font-serif">
                  In this note
                  <ChevronDown className="size-4" aria-hidden="true" />
                </summary>
                <nav aria-label="In this note" className="pb-2">
                  <TocList toc={toc} />
                </nav>
              </details>
              <nav aria-label="In this note" className="hidden xl:block">
                <div className="sticky top-8">
                  <p className="mb-2 font-serif">In this note</p>
                  <TocList toc={toc} />
                </div>
              </nav>
            </>
          )}
          <div
            className="prose-article mx-auto break-words xl:mx-0"
            dangerouslySetInnerHTML={{ __html: resolveMediaHtml(article.body_html) }}
          />
        </div>
        <div className="mx-auto mt-12 max-w-3xl">
          <div
            aria-label="Share article"
            role="group"
            className="reader-share flex flex-wrap items-center gap-2 border-y border-border py-2"
          >
            <span className="mr-2 text-sm text-muted-foreground">Share</span>
            <Button
              variant="ghost"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied("Link copied");
                  toast.success("Link copied");
                } catch {
                  setCopied("Couldn't copy the link.");
                  toast.error("Couldn't copy the link. Please copy it from your address bar.");
                }
              }}
            >
              <Copy />
              Copy link
            </Button>
            <Button asChild variant="ghost">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(article.title + " " + url)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>WhatsApp{NEW_TAB}</span>
              </a>
            </Button>
            <Button asChild variant="ghost">
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>Facebook{NEW_TAB}</span>
              </a>
            </Button>
            <span aria-live="polite" className="sr-only">
              {copied}
            </span>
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
        </div>
      </article>
      {(nextRead || related.length > 0) && (
        <section
          aria-labelledby="keep-reading"
          className="reader-keep-reading mx-auto mt-16 max-w-6xl"
        >
          <h2 id="keep-reading" className="mb-8 text-h2">
            Keep reading
          </h2>
          {nextRead && (
            <Link
              to="/articles/$slug"
              params={{ slug: nextRead.slug }}
              className="group block rounded-lg bg-secondary/30 p-8 transition-colors hover:bg-secondary/50"
            >
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                {data.next ? "Next read" : "Previous read"}
                <ArrowRight className="size-4" />
              </span>
              <span className="mt-4 block font-serif text-h3 group-hover:underline group-hover:underline-offset-4">
                {nextRead.title}
              </span>
              {nextCard?.excerpt && (
                <span className="mt-4 block max-w-[65ch] text-muted-foreground">
                  {nextCard.excerpt}
                </span>
              )}
            </Link>
          )}
          {related.length > 0 && (
            <div className="mt-12">
              <h3 className="mb-8 text-h3">More in {article.topic?.name ?? "this topic"}</h3>
              <ReaderGrid rows={related} />
            </div>
          )}
          <Button asChild variant="link" className="mt-8 px-0">
            <Link to="/articles">
              <ArrowLeft />
              Back to blog
            </Link>
          </Button>
        </section>
      )}
      {!nextRead && related.length === 0 && (
        <Button asChild variant="link" className="mt-8 px-0">
          <Link to="/articles">
            <ArrowLeft />
            Back to blog
          </Link>
        </Button>
      )}
    </div>
  );
}
