import { Link } from "@tanstack/react-router";
import { ImageIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Left-aligned editorial article card. The cover reserves a fixed 16:9 box
 * so the list never shifts while images load.
 */
export function ArticleCard({
  to,
  title,
  excerpt,
  topic,
  readingTime,
  coverUrl,
  coverAlt = "",
  className,
}: {
  to?: string;
  title: string;
  excerpt: string;
  topic: string;
  readingTime: number;
  coverUrl?: string;
  coverAlt?: string;
  className?: string;
}) {
  const body = (
    <>
      <div className="aspect-[16/9] w-full overflow-hidden rounded-lg bg-muted">
        {coverUrl ? (
          <img src={coverUrl} alt={coverAlt} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <ImageIcon className="h-8 w-8 text-sage" aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="mt-4 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <span className="text-terracotta-text">{topic}</span>
        <span aria-hidden="true">·</span>
        <span>{readingTime} min read</span>
      </p>
      <h3 className="mt-2 text-h4 text-foreground">{title}</h3>
      <p className="mt-2 line-clamp-3 text-muted-foreground">{excerpt}</p>
    </>
  );

  const classes = cn("block text-left", className);

  return (
    <article className="animate-fade-in">
      {to ? (
        <Link to={to} className={classes}>
          {body}
        </Link>
      ) : (
        <div className={classes}>{body}</div>
      )}
    </article>
  );
}
