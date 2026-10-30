import { createFileRoute } from "@tanstack/react-router";
import { ReaderPage } from "@/components/public/reader-page";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { publicHead } from "@/lib/public-types";
import { resolveMediaUrl, mediaPath, defaultWidth } from "@/lib/media";
export const Route = createFileRoute("/health-note")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQuery);
    const page = await context.queryClient.ensureQueryData(
      readerQuery("page", { slug: "health-note" }),
    );
    return { page, profile: settings.profile };
  },
  head: ({ loaderData }) =>
    publicHead(
      `${loaderData?.page.kind === "page" ? loaderData.page.title : "Health note"} · Holavia`,
      "Health information and medical advice disclaimer for Holavia.",
      undefined,
    ),
  component: StaticReaderPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function StaticReaderPage() {
  return <ReaderPage slug="health-note" />;
}
