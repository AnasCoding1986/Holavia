import { PUBLIC_CACHE_CONTROL } from "@/lib/public-types";

export function isReaderPath(path: string) {
  return (
    [
      "/",
      "/articles",
      "/topics",
      "/search",
      "/about",
      "/contact",
      "/health-note",
      "/privacy",
    ].includes(path) || /^\/(articles|topics)\/[^/]+\/?$/.test(path)
  );
}
export function cacheReaderResponse(request: Request, response: Response) {
  if (
    (request.method === "GET" || request.method === "HEAD") &&
    isReaderPath(new URL(request.url).pathname) &&
    response.status === 200 &&
    response.headers.get("content-type")?.includes("text/html") &&
    !response.headers.has("set-cookie")
  ) {
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", PUBLIC_CACHE_CONTROL);
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }
  return response;
}
