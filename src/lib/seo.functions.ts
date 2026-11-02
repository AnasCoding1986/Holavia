import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { siteRuntime } from "@/lib/public-seo";

export const siteRuntimeFn = createServerFn({ method: "GET" }).handler(() =>
  siteRuntime(getRequest().url, process.env["SITE_URL"]),
);
