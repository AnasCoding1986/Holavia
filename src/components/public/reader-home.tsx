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
        <div className="relative mx-auto max-w-6xl overflow-hidden px-4 py-8 sm:px-8 md:py-16">
          <p className="text-sm font-medium uppercase text-terracotta-text">
            {settings.topics.map((topic) => topic.name).join(" · ") || "Body · Mind · Soul"}
          </p>
          <h1 className="mt-4 text-h1">{settings.blog_title}</h1>
          <p className="mt-6 max-w-2xl font-serif text-h2">
            {settings.home_welcome || "Small, steady habits for a calmer, healthier life."}
          </p>
          <p className="mt-4 max-w-xl text-muted-foreground">
            {settings.tagline ||
              "Thoughtful notes on everyday wellbeing, one small change at a time."}
          </p>
          <Button asChild className="mt-8">
            <a href="#latest">
              Read the latest
              <ArrowDown />
            </a>
          </Button>
          <svg
            viewBox="0 0 200 140"
            role="img"
            aria-label="A small branch of leaves"
            className="mt-4 h-16 w-32 md:absolute md:bottom-8 md:right-8 md:mt-0 md:h-32 md:w-64"
          >
            <path d="M30 125 Q100 95 164 24" className="fill-none stroke-primary" strokeWidth="2" />
            <path d="M65 107 Q34 62 71 54 Q103 71 65 107Z" className="fill-sage" />
            <path d="M99 82 Q82 35 115 29 Q143 51 99 82Z" className="fill-primary" />
            <path d="M128 56 Q126 9 159 9 Q180 32 128 56Z" className="fill-sage" />
            <path d="M85 93 Q127 75 140 103 Q115 129 85 93Z" className="fill-terracotta-soft" />
            <path d="M139 44 Q178 31 188 56 Q165 80 139 44Z" className="fill-sage" />
          </svg>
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
