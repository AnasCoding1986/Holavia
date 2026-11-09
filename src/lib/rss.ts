export type FeedArticle = {
  slug: string;
  title: string;
  excerpt: string | null;
  published_at: string | null;
  status?: string;
};
const escapeXml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
export function rssXml(origin: string, title: string, articles: FeedArticle[]) {
  const items = articles
    .filter((article) => !article.status || article.status === "published")
    .map((article) => {
      const url = new URL(`/articles/${encodeURIComponent(article.slug)}`, origin).href;
      return `<item><title>${escapeXml(article.title)}</title><link>${escapeXml(url)}</link><guid isPermaLink="true">${escapeXml(url)}</guid><description>${escapeXml(article.excerpt || "")}</description>${article.published_at ? `<pubDate>${new Date(article.published_at).toUTCString()}</pubDate>` : ""}</item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escapeXml(title)}</title><link>${escapeXml(new URL("/", origin).href)}</link><description>Calm, practical notes on body, mind and soul.</description><language>en</language><atom:link href="${escapeXml(new URL("/rss.xml", origin).href)}" rel="self" type="application/rss+xml"/>\n${items}\n</channel></rss>\n`;
}
