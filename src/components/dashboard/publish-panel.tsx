import { CircleAlert, CircleCheck, ExternalLink } from "lucide-react";

import { Picture } from "@/components/picture";
import type { ImageRow } from "@/lib/dashboard-types";
import { publishChecklist } from "@/lib/publish-checklist";

type Props = {
  title: string;
  excerpt: string;
  topicId: string;
  slug: string;
  bodyHtml: string;
  cover: ImageRow | null;
  published: boolean;
};

/** Pre-publish checklist (warnings only), "View on site" and a share-card preview. */
export function PublishPanel({ title, excerpt, topicId, slug, bodyHtml, cover, published }: Props) {
  const items = publishChecklist({ title, excerpt, topicId, cover, bodyHtml });
  const host = typeof window === "undefined" ? "" : window.location.host;

  return (
    <section
      aria-labelledby="publish-panel-title"
      className="mt-8 grid gap-6 rounded-lg border border-border bg-surface p-4 sm:p-6 md:grid-cols-2"
    >
      <div>
        <h2 id="publish-panel-title" className="text-h4 text-foreground">
          {published ? "Ready for readers" : "Before you publish"}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Suggestions only. You can publish without them.
        </p>
        <ul className="mt-4 space-y-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-start gap-2 text-sm">
              {item.ok ? (
                <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
              )}
              <span className={item.ok ? "text-foreground" : "text-warning"}>
                {item.label}
                <span className="sr-only">{item.ok ? " — done" : " — missing"}</span>
              </span>
            </li>
          ))}
        </ul>
        {published ? (
          <a
            href={`/articles/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-terracotta-text underline underline-offset-2"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            View on site
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : null}
      </div>

      <div>
        <h3 className="text-sm font-medium text-foreground">How a shared link looks</h3>
        <div className="mt-2 overflow-hidden rounded-md border border-border bg-background">
          {cover ? (
            <Picture
              storagePath={cover.storage_path}
              widths={cover.widths}
              width={cover.width}
              height={cover.height}
              alt=""
              sizes="320px"
              className="aspect-[1200/630] w-full object-cover"
            />
          ) : (
            <img
              src="/og-default.png"
              width={1200}
              height={630}
              alt=""
              className="aspect-[1200/630] w-full object-cover"
            />
          )}
          <div className="space-y-1 p-4">
            <p className="text-sm uppercase tracking-wide text-muted-foreground">{host}</p>
            <p className="line-clamp-2 font-medium text-foreground">{title || "Untitled"}</p>
            {excerpt ? (
              <p className="line-clamp-2 text-sm text-muted-foreground">{excerpt}</p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
