import { createFileRoute } from "@tanstack/react-router";
import { ReaderPage } from "@/components/public/reader-page";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { publicHead } from "@/lib/public-types";
import { resolveMediaUrl, mediaPath, defaultWidth } from "@/lib/media";
export const Route = createFileRoute("/privacy")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQuery);
    const page = await context.queryClient.ensureQueryData(
      readerQuery("page", { slug: "privacy" }),
    );
    return { page, profile: settings.profile };
  },
  head: ({ loaderData }) =>
    publicHead(
      `${loaderData?.page.kind === "page" ? loaderData.page.title : "Privacy"} · Holavia`,
      "Privacy information for Holavia readers.",
      undefined,
    ),
  component: StaticReaderPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function StaticReaderPage() {
  return <ReaderPage slug="privacy" />;
}
