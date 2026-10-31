import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { dashboardHead } from "@/lib/dashboard-head";
import { englishDate } from "@/lib/public-types";
import { listPagesFn } from "@/lib/site.functions";

export const Route = createFileRoute("/dashboard/pages/")({
  head: () => dashboardHead("Pages"),
  component: PagesList,
});

function PagesList() {
  const pages = useQuery({ queryKey: ["dashboard", "pages"], queryFn: () => listPagesFn() });

  return (
    <div className="max-w-3xl">
      <h1 className="mb-2 text-2xl font-semibold text-foreground">Pages</h1>
      <p className="mb-8 text-muted-foreground">
        These four pages are always on the site. Changes go live when you save them.
      </p>
      {pages.isPending ? (
        <div className="space-y-2" aria-label="Loading pages">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : pages.isError ? (
        <p className="text-muted-foreground">The pages could not be loaded. Please refresh.</p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
          {pages.data.map((page) => (
            <li key={page.slug} className="flex flex-wrap items-center gap-2 p-4">
              <Link
                to="/dashboard/pages/$slug"
                params={{ slug: page.slug }}
                className="flex min-h-11 min-w-0 flex-1 flex-col justify-center hover:text-terracotta-text"
              >
                <span className="truncate font-medium">{page.title}</span>
                <span className="text-sm text-muted-foreground">
                  Last updated {englishDate(page.updated_at)}
                </span>
              </Link>
              <a
                href={`/${page.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-terracotta-text underline-offset-2 hover:underline"
              >
                View on site
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
