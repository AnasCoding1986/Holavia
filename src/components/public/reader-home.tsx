import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import { Button } from "./reader-button";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { ReaderCard, ReaderGrid, ReaderPagination } from "./reader-common";

export function ReaderHome({ page }: { page: number }) {
  const { data } = useSuspenseQuery(readerQuery("home", { page }));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  if (data.kind !== "home") return null;
  return (
    <>
      <section className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8 md:flex-row md:items-center md:justify-between md:gap-16 md:py-16">
          <div className="max-w-2xl">
            <h1 className="text-h1">{settings.tagline || "Feel well, the gentle way."}</h1>
            <p className="mt-4 max-w-xl text-muted-foreground md:mt-6">
              {settings.home_welcome || "Calm, practical notes on body, mind and soul."}
            </p>
            <Button asChild className="mt-6 md:mt-8">
              <a href="#latest">
                Start reading
                <ArrowDown />
              </a>
            </Button>
          </div>
          <img
            src="/icon-512.png"
            alt=""
            aria-hidden="true"
            width={512}
            height={512}
            decoding="async"
            className="hidden h-64 w-64 shrink-0 md:block"
          />
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        {data.featured && (
          <section aria-label="Featured article" className="border-b border-border py-12">
            <ReaderCard article={data.featured} prominent />
          </section>
        )}
        <nav aria-label="Browse by topic" className="flex flex-wrap gap-2 py-8">
          <Button variant="secondary" asChild className="rounded-full">
            <Link to="/articles">All</Link>
          </Button>
          {data.topics.map((topic) => (
            <Button variant="outline" asChild key={topic.id} className="rounded-full">
              <Link to="/topics/$slug" params={{ slug: topic.slug }}>
                {topic.name}
              </Link>
            </Button>
          ))}
        </nav>
        <section id="latest" className="scroll-mt-8">
          <h2 className="mb-8 text-h2">The latest notes</h2>
          <ReaderGrid
            rows={data.latest.rows}
            empty={
              data.featured
                ? "More notes are on their way. Come back soon."
                : "The first notes are being written. Come back soon."
            }
          />
          <ReaderPagination list={data.latest} to="/" loadMore />
        </section>
      </div>
    </>
  );
}
