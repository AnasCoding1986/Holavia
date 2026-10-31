import { Monitor, Smartphone, X } from "lucide-react";
import { useState } from "react";

import { Picture } from "@/components/picture";
import { Button } from "@/components/ui/button";
import type { ImageRow } from "@/lib/dashboard-types";
import { resolveMediaHtml } from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * Preview of the current editor content with the real public styles,
 * before anything is published. Phone width is a 390px frame.
 */
export function ArticlePreview({
  title,
  topicName,
  html,
  readingTime,
  date,
  cover,
  onClose,
  hideMeta = false,
}: {
  hideMeta?: boolean;
  cover?: ImageRow | null;
  title: string;
  topicName: string;
  html: string;
  readingTime: number;
  date: string;
  onClose?: () => void;
}) {
  const [width, setWidth] = useState<"desktop" | "phone">("desktop");

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
        <div className="flex gap-1" role="group" aria-label="Preview width">
          <Button
            variant={width === "desktop" ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={width === "desktop"}
            onClick={() => setWidth("desktop")}
          >
            <Monitor className="h-4 w-4" aria-hidden="true" />
            Desktop
          </Button>
          <Button
            variant={width === "phone" ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={width === "phone"}
            onClick={() => setWidth("phone")}
          >
            <Smartphone className="h-4 w-4" aria-hidden="true" />
            Phone
          </Button>
        </div>
        {onClose ? (
          <Button variant="ghost" size="icon" aria-label="Close preview" onClick={onClose}>
            <X className="h-5 w-5" aria-hidden="true" />
          </Button>
        ) : null}
      </div>
      <div className="mt-4 min-h-0 flex-1 overflow-auto rounded-lg bg-muted p-4">
        <div
          className={cn(
            "mx-auto rounded-lg bg-background p-6 shadow-soft",
            width === "phone" ? "w-[390px] max-w-full" : "max-w-2xl",
          )}
        >
          <p className={cn("text-sm font-medium text-muted-foreground", hideMeta && "hidden")}>
            <span className="text-terracotta-text">{topicName}</span>
            <span aria-hidden="true"> · </span>
            {date}
            <span aria-hidden="true"> · </span>
            {readingTime} min read
          </p>
          <h1 className="mt-2 text-h2 text-foreground">{title || "Untitled"}</h1>
          {/* Sanitized server-side on save; here it is the owner's own draft. */}
          {cover ? (
            <Picture
              storagePath={cover.storage_path}
              widths={cover.widths}
              width={cover.width}
              height={cover.height}
              alt={cover.alt_text}
              sizes={width === "phone" ? "390px" : "672px"}
              priority
              className="mt-6 w-full rounded-lg"
            />
          ) : null}
          <div
            className="prose-article mt-8"
            dangerouslySetInnerHTML={{ __html: resolveMediaHtml(html) }}
          />
        </div>
      </div>
    </div>
  );
}
