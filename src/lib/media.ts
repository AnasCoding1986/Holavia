/**
 * Portable picture URLs. The database and article HTML only ever contain
 * "/media/<yyyy>/<uuid>/<width>.webp". These helpers turn that path into the
 * current public storage URL at render time, so a storage move never means
 * rewriting stored content.
 */

export const MEDIA_PREFIX = "/media/";
export const VARIANT_WIDTHS = [480, 960, 1600] as const;
export const IMAGES_BUCKET = "images";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const STORAGE_PATH_RE = new RegExp(`^\\d{4}/${UUID}$`);
export const MEDIA_FILE_RE = new RegExp(`^\\d{4}/${UUID}/\\d{1,4}\\.webp$`);
const MEDIA_SRC_RE = new RegExp(`^/media/\\d{4}/${UUID}/\\d{1,4}\\.webp$`);

/** Widths to generate for an original of this width. Never upscales. */
export function variantWidths(originalWidth: number): number[] {
  const w = Math.max(1, Math.floor(originalWidth));
  const fits = VARIANT_WIDTHS.filter((v) => v <= w);
  return fits.length ? [...fits] : [w];
}

export function mediaPath(storagePath: string, width: number): string {
  return `${MEDIA_PREFIX}${storagePath}/${width}.webp`;
}

export function mediaSrcset(storagePath: string, widths: number[]): string {
  return [...widths]
    .sort((a, b) => a - b)
    .map((w) => `${mediaPath(storagePath, w)} ${w}w`)
    .join(", ");
}

/** The default src: the largest width up to 960, otherwise the smallest. */
export function defaultWidth(widths: number[]): number {
  const sorted = [...widths].sort((a, b) => a - b);
  const upTo = sorted.filter((w) => w <= 960);
  return upTo.at(-1) ?? sorted[0] ?? 960;
}

export function isMediaSrc(src: string): boolean {
  return MEDIA_SRC_RE.test(src);
}

export function isMediaSrcset(srcset: string): boolean {
  const parts = srcset
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    parts.length > 0 &&
    parts.every((p) => {
      const [url, descriptor, ...rest] = p.split(/\s+/);
      return (
        rest.length === 0 && !!url && isMediaSrc(url) && (!descriptor || /^\d+w$/.test(descriptor))
      );
    })
  );
}

function defaultSupabaseUrl(): string {
  return (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? "";
}

export function publicStorageBase(supabaseUrl: string = defaultSupabaseUrl()): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${IMAGES_BUCKET}/`;
}

/** "/media/2026/<uuid>/960.webp" → current public storage URL. Other URLs pass through. */
export function resolveMediaUrl(src: string, supabaseUrl: string = defaultSupabaseUrl()): string {
  if (!src.startsWith(MEDIA_PREFIX)) return src;
  return publicStorageBase(supabaseUrl) + src.slice(MEDIA_PREFIX.length);
}

export function resolveSrcset(srcset: string, supabaseUrl: string = defaultSupabaseUrl()): string {
  return srcset
    .split(",")
    .map((part) => {
      const [url, ...rest] = part.trim().split(/\s+/);
      return [resolveMediaUrl(url ?? "", supabaseUrl), ...rest].join(" ");
    })
    .join(", ");
}

/** Rewrites src/srcset attributes in stored article HTML for rendering. */
export function resolveMediaHtml(html: string, supabaseUrl: string = defaultSupabaseUrl()): string {
  return html.replace(/\b(src|srcset)="([^"]*)"/g, (_m, attr: string, value: string) =>
    attr === "src"
      ? `src="${resolveMediaUrl(value, supabaseUrl)}"`
      : `srcset="${resolveSrcset(value, supabaseUrl)}"`,
  );
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
