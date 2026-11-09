import { mediaPath, mediaSrcset, resolveMediaUrl, resolveSrcset, defaultWidth } from "@/lib/media";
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
  if (!runtime.indexable || ["/search", "/admin", "/login", "/reset-password"].includes(pathname))
    response.headers.set("X-Robots-Tag", "noindex");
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
  const width =
    image?.share_width === null
      ? 0
      : (image?.share_width ??
        [...widths].sort((a, b) => Math.abs(a - 1200) - Math.abs(b - 1200) || a - b)[0] ??
        0);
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
    alt: "Holavia — Body, mind and soul",
  };
}

export type ReaderSeo = SeoRuntime & {
  blog_title?: string | null;
  tagline: string | null;
  share: PublicImage | null;
};
/** Head for missing or failed reader pages; the root head supplies the absolute default share image. */
export function unavailableHead(
  title = "Unavailable · Holavia",
  description = "This Holavia page isn't available. Find something new to read on body, mind and soul.",
) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
    ],
  };
}
export function readerHead(options: {
  seo?: ReaderSeo | undefined;
  path: string;
  page?: number;
  title: string;
  description: string;
  article?: PublicArticle | null;
  noindex?: boolean;
  jsonLd?: (seo: ReaderSeo, url: string) => unknown[];
}) {
  const { seo, path, page, title, description, article } = options;
  if (!seo) return unavailableHead();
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
    links: [
      { rel: "canonical", href: url },
      ...(article?.cover
        ? [
            {
              rel: "preload",
              as: "image",
              href: resolveMediaUrl(
                mediaPath(article.cover.storage_path, defaultWidth(article.cover.widths)),
              ),
              imageSrcSet: resolveSrcset(
                mediaSrcset(article.cover.storage_path, article.cover.widths),
              ),
              imageSizes: "(min-width: 1152px) 1152px, 100vw",
              fetchPriority: "high" as const,
            },
          ]
        : []),
    ],
    scripts: (options.jsonLd?.(seo, url) ?? []).map((data) => ({
      type: "application/ld+json",
      children: jsonLdText(data),
    })),
  };
}

export function metaDescription(text: string) {
  return text.replace(/\s+/g, " ").trim().slice(0, 155);
}

/** JSON for a script tag: escapes <, >, & and line separators so content can never close the tag. */
export function jsonLdText(data: unknown) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const blogName = (seo: ReaderSeo) => seo.blog_title?.trim() || "Holavia";

export function websiteLd(seo: ReaderSeo) {
  const url = canonicalUrl(seo.origin, "/");
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: blogName(seo),
    url,
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${seo.origin}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
}

export function organizationLd(seo: ReaderSeo) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: blogName(seo),
    url: canonicalUrl(seo.origin, "/"),
    logo: {
      "@type": "ImageObject",
      url: new URL("/icon-512.png", seo.origin).href,
      width: 512,
      height: 512,
    },
  };
}

export function breadcrumbLd(seo: ReaderSeo, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: canonicalUrl(seo.origin, item.path),
    })),
  };
}

export function blogPostingLd(
  seo: ReaderSeo,
  url: string,
  article: PublicArticle,
  description: string,
) {
  const org = { "@type": "Organization", name: blogName(seo), url: canonicalUrl(seo.origin, "/") };
  const image = shareImage(seo.origin, article.cover ?? seo.share);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description,
    image: { "@type": "ImageObject", url: image.url, width: image.width, height: image.height },
    wordCount:
      article.word_count ??
      article.body_html
        .replace(/<[^>]*>/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length,
    articleSection: article.topic?.name,
    inLanguage: "en",
    ...(article.published_at ? { datePublished: article.published_at } : {}),
    dateModified: article.updated_at,
    author: org,
    publisher: {
      ...org,
      logo: { "@type": "ImageObject", url: new URL("/icon-512.png", seo.origin).href },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
  };
}

export function articleLd(
  seo: ReaderSeo,
  url: string,
  article: PublicArticle,
  description: string,
) {
  const crumbs = [{ name: "Home", path: "/" }];
  if (article.topic)
    crumbs.push({
      name: article.topic.name,
      path: `/topics/${encodeURIComponent(article.topic.slug)}`,
    });
  crumbs.push({ name: article.title, path: `/articles/${encodeURIComponent(article.slug)}` });
  return [blogPostingLd(seo, url, article, description), breadcrumbLd(seo, crumbs)];
}

const xml = (v: string) =>
  v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const STATIC_SITEMAP_PATHS = [
  "/",
  "/articles",
  "/topics",
  "/about",
  "/contact",
  "/health-note",
  "/privacy",
];

/** Callers pass published articles only; lastmod is the article's own content timestamp. */
export function sitemapXml(
  origin: string,
  data: { topics: { slug: string }[]; articles: { slug: string; updated_at: string }[] },
) {
  const urls: { loc: string; lastmod?: string }[] = [
    ...STATIC_SITEMAP_PATHS.map((p) => ({ loc: canonicalUrl(origin, p) })),
    ...data.topics.map((t) => ({
      loc: canonicalUrl(origin, `/topics/${encodeURIComponent(t.slug)}`),
    })),
    ...data.articles.map((a) => ({
      loc: canonicalUrl(origin, `/articles/${encodeURIComponent(a.slug)}`),
      lastmod: a.updated_at,
    })),
  ];
  const body = urls
    .map(
      (u) =>
        `  <url><loc>${xml(u.loc)}</loc>${u.lastmod ? `<lastmod>${xml(u.lastmod)}</lastmod>` : ""}</url>`,
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function robotsTxt(runtime: SeoRuntime) {
  if (!runtime.indexable) return "User-agent: *\nDisallow: /\n";
  return [
    "User-agent: *",
    "Allow: /",
    "Disallow: /dashboard",
    "Disallow: /admin",
    "Disallow: /login",
    "Disallow: /reset-password",
    "Disallow: /search",
    "",
    `Sitemap: ${new URL("/sitemap.xml", runtime.origin).href}`,
    "",
  ].join("\n");
}
