import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { readerQuery } from "@/lib/public-query";
import { ReaderGrid, ReaderPagination } from "./reader-common";
import { ReaderSearch } from "./reader-shell";

export function ReaderList({
  kind,
  page = 1,
  slug = "",
  q = "",
}: {
  kind: "articles" | "topic" | "search" | "topics";
  page?: number;
  slug?: string;
  q?: string;
}) {
  const { data } = useSuspenseQuery(readerQuery(kind, { page, slug, q }));
  if (data.kind === "topics")
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
        <h1 className="text-h1">Topics</h1>
        <div className="mt-12 divide-y divide-border border-y border-border">
          {data.topics.map((topic) => (
            <Link
              key={topic.id}
              to="/topics/$slug"
              params={{ slug: topic.slug }}
              className="flex min-h-11 items-center justify-between gap-4 py-8"
            >
              <div>
                <h2 className="text-h2">{topic.name}</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {topic.count} {topic.count === 1 ? "note" : "notes"}
                </p>
              </div>
              <ArrowRight className="size-6 text-terracotta" />
            </Link>
          ))}
        </div>
        {!data.topics.length && (
          <p className="mt-8 text-muted-foreground">
            Topics are being gathered. Please check back soon.
          </p>
        )}
      </div>
    );
  if (data.kind !== "articles" && data.kind !== "topic" && data.kind !== "search") return null;
  const title =
    data.kind === "topic" ? data.topic.name : data.kind === "search" ? "Search" : "Articles";
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8">
      <h1 className="text-h1">{title}</h1>
      {data.kind === "articles" && (
        <p className="mt-4 text-muted-foreground">Notes on food, sleep, mind and movement.</p>
      )}
      {data.kind === "search" && (
        <>
          <div className="mt-8 max-w-xl">
            <ReaderSearch id="results-search" />
          </div>
          <p className="mt-6 break-words text-muted-foreground">
            {q
              ? `${data.list.total} ${data.list.total === 1 ? "result" : "results"} for “${q}”`
              : "What would you like to read about?"}
          </p>
        </>
      )}
      <div className="mt-12">
        {data.kind === "search" && !q ? null : (
          <ReaderGrid
            rows={data.list.rows}
            empty={
              data.kind === "search"
                ? "No notes matched your search. Try another word or browse all articles."
                : "No notes in this collection yet. Please check back soon."
            }
          />
        )}
      </div>
      {data.kind === "search" && q && !data.list.rows.length && (
        <Button asChild variant="link" className="mt-4 px-0">
          <Link to="/articles">
            Browse all articles
            <ArrowRight />
          </Link>
        </Button>
      )}
      <ReaderPagination
        list={data.list}
        to={
          data.kind === "topic" ? "/topics/$slug" : data.kind === "search" ? "/search" : "/articles"
        }
        slug={slug}
        q={data.kind === "search" ? q : undefined}
      />
    </div>
  );
}
