import { defaultWidth, mediaPath, mediaSrcset, resolveMediaUrl, resolveSrcset } from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * Responsive picture from the images table. width/height reserve space so
 * nothing shifts; covers pass priority for eager loading.
 */
export function Picture({
  storagePath,
  widths,
  width,
  height,
  alt,
  sizes = "100vw",
  priority = false,
  className,
}: {
  storagePath: string;
  widths: number[];
  width: number | null;
  height: number | null;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <img
      src={resolveMediaUrl(mediaPath(storagePath, defaultWidth(widths)))}
      srcSet={resolveSrcset(mediaSrcset(storagePath, widths))}
      sizes={sizes}
      width={width ?? undefined}
      height={height ?? undefined}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      {...(priority ? { fetchPriority: "high" as const } : {})}
      className={cn("h-auto max-w-full", className)}
    />
  );
}
