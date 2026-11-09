import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  useLocation,
} from "@tanstack/react-router";
import { Suspense, useEffect, type ReactNode } from "react";
import sourceSansWoff2 from "@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2?url";
import frauncesWoff2 from "@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2?url";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { ReaderShell } from "@/components/public/reader-shell";
import { ReaderPending, ReaderNotFound } from "@/components/public/reader-common";
import { Button } from "@/components/public/reader-button";
import { Logo } from "@/components/logo";
import { unavailableHead } from "@/lib/public-seo";
import { isReaderPath } from "@/lib/public-path";
import { siteRuntimeFn } from "@/lib/seo.functions";
import { readerQuery } from "@/lib/public-query";

function ErrorFrame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-6 sm:px-8">
          <a href="/" aria-label="Holavia home" className="inline-flex min-h-11 items-center">
            <Logo size="md" />
          </a>
        </div>
      </header>
      <main id="content" className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-8">
        {children}
      </main>
    </div>
  );
}

function NotFoundComponent() {
  const { pathname } = useLocation();
  // Reader paths already render inside the reader header and footer.
  const body = <ReaderNotFound />;
  return isReaderPath(pathname) ? body : <ErrorFrame>{body}</ErrorFrame>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  // Readers only ever see a friendly message; details stay in the logs.
  return (
    <ErrorFrame>
      <div role="alert">
        <h1 className="text-h1">This page didn't load</h1>
        <p className="mt-6 text-muted-foreground">
          Something went wrong on our side. Please try again, or head back home.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <Button
            onClick={async () => {
              await router.invalidate();
              reset();
            }}
          >
            Try again
          </Button>
          <Button asChild variant="outline">
            <a href="/">Go home</a>
          </Button>
        </div>
      </div>
    </ErrorFrame>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ context, matches }) => {
    if (matches.length === 1) {
      // Unknown addresses only: do not add requests to home or other normal pages.
      const discovery = await context.queryClient
        .ensureQueryData(readerQuery("discovery"))
        .catch(() => undefined);
      return { discovery };
    }
    return { discovery: undefined };
  },
  loader: async ({ context }) => ({ ...(await siteRuntimeFn()), discovery: context.discovery }),
  head: ({ loaderData, matches }) => {
    // Only the root matched: an unknown URL.
    const missing = matches.length === 1 || matches.some((m) => m.status === "notFound");
    const failed = matches.some((m) => m.status === "error");
    const fallback = missing
      ? unavailableHead(
          "Page not found · Holavia",
          "This Holavia page isn't here. Browse calm notes on body, mind and soul.",
        )
      : failed
        ? unavailableHead(
            "Something went wrong · Holavia",
            "This Holavia page didn't load. Please try again in a moment.",
          )
        : null;
    const share = new URL("/og-default.png", loaderData?.origin ?? "http://localhost").href;
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        ...(!loaderData?.indexable ? [{ name: "robots", content: "noindex, nofollow" }] : []),
        ...(fallback?.meta ?? [
          { title: "Holavia — Calm notes on body, mind and soul" },
          {
            name: "description",
            content:
              "Holavia is a calm, minimal health blog about body, mind and soul — unhurried notes without the hype.",
          },
          {
            property: "og:title",
            content: "Holavia — Calm notes on body, mind and soul",
          },
          {
            property: "og:description",
            content:
              "Holavia is a calm, minimal health blog about body, mind and soul — unhurried notes without the hype.",
          },
        ]),
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Holavia" },
        { name: "twitter:card", content: "summary_large_image" },
        // Default share card so no page ever falls back to the host's preview image; leaf routes override it.
        ...(loaderData?.origin
          ? [
              { property: "og:image", content: share },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              { property: "og:image:alt", content: "Holavia — Body, mind and soul" },
              { name: "twitter:image", content: share },
            ]
          : []),
        ...(fallback?.meta ?? []),
      ],
      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
        { rel: "icon", href: "/icon-32.png", sizes: "32x32", type: "image/png" },
        { rel: "icon", href: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { rel: "apple-touch-icon", href: "/icon-512.png", type: "image/png" },
        { rel: "manifest", href: "/site.webmanifest" },
        ...(matches.some((m) => isReaderPath(m.pathname))
          ? [
              {
                rel: "alternate",
                type: "application/rss+xml",
                title: "Holavia",
                href: new URL("/rss.xml", loaderData?.origin ?? "http://localhost").href,
              },
              {
                rel: "preload",
                as: "font",
                type: "font/woff2",
                href: frauncesWoff2,
                  crossOrigin: "anonymous" as const,
              },
            ]
          : []),
        {
          rel: "preload",
          as: "font",
          type: "font/woff2",
          href: sourceSansWoff2,
          crossOrigin: "anonymous",
        },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { pathname } = useLocation();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      {isReaderPath(pathname) ? (
        <Suspense fallback={<ReaderPending />}>
          <ReaderShell>
            <Outlet />
          </ReaderShell>
        </Suspense>
      ) : (
        <Outlet />
      )}
      <Toaster />
    </QueryClientProvider>
  );
}
