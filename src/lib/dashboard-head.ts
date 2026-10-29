/** Leaf metadata keeps each private dashboard view identifiable in browser tabs. */
export function dashboardHead(page: string) {
  const title = `${page} · Holavia dashboard`;
  const description = `Private Holavia owner dashboard: ${page.toLowerCase()}.`;
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  };
}
