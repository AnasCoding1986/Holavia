import { createFileRoute } from "@tanstack/react-router";
import { ReaderPage } from "@/components/public/reader-page";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { publicHead } from "@/lib/public-types";
import { resolveMediaUrl, mediaPath, defaultWidth } from "@/lib/media";
export const Route = createFileRoute("/contact")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQuery);
    const page = await context.queryClient.ensureQueryData(
      readerQuery("page", { slug: "contact" }),
    );
    return { page, profile: settings.profile };
  },
  head: ({ loaderData }) =>
    publicHead(
      `${loaderData?.page.kind === "page" ? loaderData.page.title : "Contact"} · Holavia`,
      "Get in touch with Holavia.",
      undefined,
    ),
  component: StaticReaderPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function StaticReaderPage() {
  return <ReaderPage slug="contact" />;
}
