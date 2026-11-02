import { createFileRoute } from "@tanstack/react-router";
import { ReaderPage } from "@/components/public/reader-page";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/about")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQuery);
    const page = await context.queryClient.ensureQueryData(readerQuery("page", { slug: "about" }));
    return { page, profile: settings.profile };
  },
  head: ({ loaderData }) =>
    readerHead({
      seo: loaderData?.page.seo,
      path: "/about",
      title: `${loaderData?.page.kind === "page" ? loaderData.page.title : "About"} · Holavia`,
      description:
        (loaderData?.page.kind === "page" ? loaderData.page.meta_description : "") ||
        "About Holavia and its notes on everyday wellbeing.",
    }),
  component: StaticReaderPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function StaticReaderPage() {
  return <ReaderPage slug="about" />;
}
