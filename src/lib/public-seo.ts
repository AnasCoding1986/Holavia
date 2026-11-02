import { mediaPath } from "@/lib/media";
import { showUpdatedDate, type PublicArticle, type PublicImage } from "@/lib/public-types";

export function siteRuntime(requestUrl: string, siteUrl?: string) {
  const request = new URL(requestUrl);
  let configured: URL | undefined;
  try {
    const url = new URL(siteUrl ?? "");
    if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password)
      configured = url;
  } catch {
    /* An absent or invalid deployment URL must never allow indexing. */
  }
  return {
    origin: configured?.origin ?? request.origin,
    indexable: !!configured && configured.host === request.host,
  };
}

export type SeoRuntime = ReturnType<typeof siteRuntime>;
export function applyIndexingHeader(response: Response, runtime: SeoRuntime, pathname: string) {
  if (!runtime.indexable || pathname === "/search") response.headers.set("X-Robots-Tag", "noindex");
}
export function canonicalUrl(origin: string, path: string, page = 1) {
  const url = new URL(path, origin);
  url.search = "";
  url.hash = "";
  if (Number.isSafeInteger(page) && page > 1) url.searchParams.set("page", String(page));
  return url.href;
}

export function shareImage(origin: string, image?: PublicImage | null) {
  const widths = image?.widths.filter((w) => Number.isInteger(w) && w > 0) ?? [];
  const width = widths.includes(1600) ? 1600 : Math.max(0, ...widths);
  if (image && width && image.width && image.height) {
    return {
      url: new URL(mediaPath(image.storage_path, width), origin).href,
      width,
      height: Math.max(1, Math.round((image.height * width) / image.width)),
      alt: image.alt_text || "Holavia picture",
    };
  }
  return {
    url: new URL("/og-default.png", origin).href,
    width: 1200,
    height: 630,
    alt: "Holavia — Food, sleep, mind and movement",
  };
}

export type ReaderSeo = SeoRuntime & { tagline: string | null; share: PublicImage | null };
export function readerHead(options: {
  seo?: ReaderSeo | undefined;
  path: string;
  page?: number;
  title: string;
  description: string;
  article?: PublicArticle | null;
  noindex?: boolean;
}) {
  const { seo, path, page, title, description, article } = options;
  if (!seo) return { meta: [{ title }, { name: "robots", content: "noindex, nofollow" }] };
  const url = canonicalUrl(seo.origin, path, page);
  const image = shareImage(seo.origin, article?.cover ?? seo.share);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "theme-color", content: "#F6F2E6" },
      ...(!seo.indexable || options.noindex
        ? [{ name: "robots", content: "noindex, nofollow" }]
        : []),
      { property: "og:site_name", content: "Holavia" },
      { property: "og:type", content: article ? "article" : "website" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:locale", content: "en_US" },
      { property: "og:image", content: image.url },
      { property: "og:image:width", content: String(image.width) },
      { property: "og:image:height", content: String(image.height) },
      { property: "og:image:alt", content: image.alt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:url", content: url },
      { name: "twitter:image", content: image.url },
      { name: "twitter:image:alt", content: image.alt },
      ...(article?.published_at
        ? [{ property: "article:published_time", content: article.published_at }]
        : []),
      ...(article?.topic ? [{ property: "article:section", content: article.topic.name }] : []),
      ...(article && showUpdatedDate(article.published_at, article.updated_at)
        ? [{ property: "article:modified_time", content: article.updated_at }]
        : []),
    ],
    links: [{ rel: "canonical", href: url }],
  };
}

export function metaDescription(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 155);
}
