import { createFileRoute } from "@tanstack/react-router";
import { ReaderPage } from "@/components/public/reader-page";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/privacy")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQuery);
    const page = await context.queryClient.ensureQueryData(
      readerQuery("page", { slug: "privacy" }),
    );
    return { page, profile: settings.profile };
  },
  head: ({ loaderData }) =>
    readerHead({
      seo: loaderData?.page.seo,
      path: "/privacy",
      title: `${loaderData?.page.kind === "page" ? loaderData.page.title : "Privacy"} · Holavia`,
      description:
        (loaderData?.page.kind === "page" ? loaderData.page.meta_description : "") ||
        "Privacy information for Holavia readers.",
    }),
  component: StaticReaderPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function StaticReaderPage() {
  return <ReaderPage slug="privacy" />;
}
