import { Link, useRouter, useMatches, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, Search } from "lucide-react";
import { Button } from "./reader-button";
import { Skeleton } from "@/components/ui/skeleton";
import { Picture } from "@/components/picture";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import { readerQuery } from "@/lib/public-query";
import { leafVariant, titleMatches } from "@/lib/discovery";
import type { PublicCard, PublicList, PublicTopic } from "@/lib/public-types";

export function ReaderCard({
  article,
  prominent = false,
  query = "",
}: {
  article: PublicCard;
  prominent?: boolean;
  query?: string;
}) {
  return (
    <article
      className={
        prominent
          ? "reader-card grid items-center gap-6 md:grid-cols-2 md:gap-12"
          : "reader-card min-w-0"
      }
    >
      <Link
        to="/articles/$slug"
        params={{ slug: article.slug }}
        aria-label={`Read ${article.title}`}
        tabIndex={-1}
        className="block aspect-[16/9] overflow-hidden rounded-lg bg-secondary"
      >
        {article.cover ? (
          <Picture
            {...article.cover}
            storagePath={article.cover.storage_path}
            alt={article.cover.alt_text}
            sizes={
              prominent
                ? "(min-width: 768px) 50vw, 100vw"
                : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            }
            priority={prominent}
            className="reader-cover h-full w-full object-cover"
          />
        ) : (
          <LeafPanel slug={article.slug} />
        )}
      </Link>
      <div>
        <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          {article.topic && (
            <Link
              to="/topics/$slug"
              params={{ slug: article.topic.slug }}
              className="-my-3 inline-flex min-h-11 items-center text-terracotta-text"
            >
              {article.topic.name}
            </Link>
          )}
          <span aria-hidden="true">·</span>
          <span>{article.reading_time_minutes} min read</span>
        </p>
        <h2 className={prominent ? "mt-4 text-h2" : "mt-2 text-h3"}>
          <Link
            to="/articles/$slug"
            params={{ slug: article.slug }}
            className="reader-card-title break-words"
          >
            {query
              ? titleMatches(article.title, query).map((part, index) =>
                  part.matched ? (
                    <mark key={index} className="bg-secondary text-foreground">
                      {part.text}
                    </mark>
                  ) : (
                    part.text
                  ),
                )
              : article.title}
          </Link>
        </h2>
        <p className="mt-4 line-clamp-3 text-muted-foreground">{article.excerpt}</p>
        {prominent && (
          <Button asChild variant="link" className="mt-4 px-0">
            <Link to="/articles/$slug" params={{ slug: article.slug }}>
              Read the article
              <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
    </article>
  );
}
export function ReaderGrid({
  rows,
  empty = "There are no notes here yet.",
  query = "",
}: {
  rows: PublicCard[];
  empty?: string;
  query?: string;
}) {
  return rows.length ? (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((article) => (
        <ReaderCard key={article.id} article={article} query={query} />
      ))}
    </div>
  ) : (
    <div className="border-y border-border py-12">
      <BookOpen className="size-8 text-terracotta" aria-hidden="true" />
      <p className="mt-4 text-muted-foreground">{empty}</p>
    </div>
  );
}
export function ReaderPagination({
  list,
  to,
  slug,
  q,
  loadMore = false,
}: {
  list: PublicList;
  to: "/" | "/articles" | "/topics/$slug" | "/search";
  slug?: string;
  q?: string | undefined;
  loadMore?: boolean;
}) {
  const pages = Math.ceil(list.total / list.pageSize);
  if (pages <= 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-6"
    >
      {list.page > 1 ? (
        <Button asChild variant="outline">
          <Link
            to={to}
            params={{ slug: slug ?? "" }}
            search={{ page: list.page - 1, ...(q !== undefined ? { q } : {}) }}
          >
            <ArrowLeft />
            Previous
          </Link>
        </Button>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground">
        Page {list.page} of {pages}
      </span>
      {list.page < pages ? (
        <Button asChild variant="outline">
          <Link
            to={to}
            params={{ slug: slug ?? "" }}
            search={{ page: list.page + 1, ...(q !== undefined ? { q } : {}) }}
          >
            {loadMore ? "Load more" : "Next"}
            <ArrowRight />
          </Link>
        </Button>
      ) : (
        <span />
      )}
    </nav>
  );
}
export function ReaderPending() {
  return (
    <div
      aria-label="Loading notes"
      aria-busy="true"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-8"
    >
      <Skeleton className="h-12 w-64" />
      <Skeleton className="mt-4 h-6 w-full max-w-md" />
      <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i}>
            <Skeleton className="aspect-[16/9] w-full" />
            <Skeleton className="mt-4 h-8 w-3/4" />
            <Skeleton className="mt-4 h-6 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
export function ReaderNotFound() {
  const router = useRouter();
  const initial = useMatches({
    select: (matches) => {
      const rootData = matches[0]?.loaderData;
      return rootData && "discovery" in rootData ? rootData.discovery : undefined;
    },
  });
  const { data, isPending } = useQuery(
    {
      ...readerQuery("discovery"),
      ...(initial ? { initialData: initial } : {}),
      enabled: !initial,
    },
    router.options.context.queryClient,
  );
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
      <p className="text-terracotta-text">404</p>
      <h1 className="mt-4 text-h1">This page isn't here</h1>
      <p className="mt-6 text-muted-foreground">
        The note you're looking for may have moved. Find something new to read instead.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Button asChild>
          <Link to="/articles">
            Browse articles
            <ArrowRight />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/">Go home</Link>
        </Button>
      </div>
      <div className="mt-8 max-w-xl">
        <DiscoverySearch id="not-found-search" />
      </div>
      <div className="min-h-96">
        {isPending ? (
          <ReaderPending />
        ) : data?.kind === "discovery" ? (
          <RecentNotes rows={data.recent} />
        ) : null}
      </div>
    </div>
  );
}
export function ReaderError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div role="alert" className="mx-auto max-w-6xl px-4 py-16 sm:px-8">
      <h1 className="text-h2">These notes couldn't load</h1>
      <p className="mt-4 text-muted-foreground">Please try again in a moment.</p>
      <Button
        className="mt-8"
        onClick={async () => {
          await router.invalidate();
          reset();
        }}
      >
        Try again
      </Button>
    </div>
  );
}

/** Calm brand leaf pattern shown when an article has no cover picture. */
function LeafPanel({ slug }: { slug: string }) {
  const variant = leafVariant(slug);
  const transforms = [
    "",
    "translate(160 0) scale(-1 1)",
    "translate(160 90) rotate(180)",
    "translate(0 90) scale(1 -1)",
  ];
  return (
    <svg
      viewBox="0 0 160 90"
      aria-hidden="true"
      className="reader-cover h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="160" height="90" className={variant % 2 ? "fill-muted" : "fill-secondary"} />
      <g transform={transforms[variant]}>
        <path d="M20 84 Q80 64 136 14" className="fill-none stroke-primary" strokeWidth="1.5" />
        <path d="M50 72 Q30 44 54 38 Q74 50 50 72Z" className="fill-sage" />
        <path d="M80 56 Q70 26 92 22 Q110 36 80 56Z" className="fill-primary" />
        <path d="M106 38 Q106 8 128 8 Q140 22 106 38Z" className="fill-sage" />
        <path d="M70 64 Q98 52 106 70 Q90 86 70 64Z" className="fill-terracotta-soft" />
      </g>
    </svg>
  );
}

export function TopicLinks({ topics }: { topics: PublicTopic[] }) {
  return (
    <nav aria-label="Explore by topic" className="flex flex-wrap gap-2">
      {topics.map((topic) => (
        <Button key={topic.id} asChild variant="outline" className="rounded-full">
          <Link to="/topics/$slug" params={{ slug: topic.slug }}>
            {topic.name}
          </Link>
        </Button>
      ))}
    </nav>
  );
}

export function RecentNotes({ rows }: { rows: PublicCard[] }) {
  if (!rows.length) return null;
  return (
    <section className="mt-12 border-t border-sage pt-8" aria-label="Recent notes">
      <h2 className="mb-8 text-h3">Latest notes</h2>
      <ReaderGrid rows={rows} />
    </section>
  );
}

function DiscoverySearch({ id }: { id: string }) {
  return (
    <form action="/search" method="get" role="search" className="flex min-w-0 gap-2">
      <label htmlFor={id} className="sr-only">
        Search notes
      </label>
      <Input id={id} name="q" type="search" placeholder="Search notes…" maxLength={300} />
      <Button size="icon" type="submit" aria-label="Search">
        <Search />
      </Button>
    </form>
  );
}
