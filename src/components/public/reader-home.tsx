import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowDown } from "lucide-react";
import { Button } from "./reader-button";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { ReaderCard, ReaderGrid, ReaderPagination, TopicLinks } from "./reader-common";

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
            loading="lazy"
            className="hidden h-64 w-64 shrink-0 md:block"
          />
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 sm:px-8">
        {data.featured && (
          <section aria-label="Featured article" className="border-b border-sage py-8 md:py-24">
            <ReaderCard article={data.featured} prominent />
          </section>
        )}
        <section aria-labelledby="explore-label" className="border-b border-sage py-8 md:py-16">
          <h2 id="explore-label" className="mb-6 text-h3">
            Explore by topic
          </h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" asChild className="rounded-full">
              <Link to="/articles">All</Link>
            </Button>
            <TopicLinks topics={data.topics} />
          </div>
        </section>
        <section id="latest" className="scroll-mt-8 py-8 md:py-24">
          <h2 className="mb-8 text-h3">Latest</h2>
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
