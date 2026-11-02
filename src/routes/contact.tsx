import { createFileRoute } from "@tanstack/react-router";
import { ReaderPage } from "@/components/public/reader-page";
import { ReaderPending, ReaderError, ReaderNotFound } from "@/components/public/reader-common";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { readerHead } from "@/lib/public-seo";
export const Route = createFileRoute("/contact")({
  loader: async ({ context }) => {
    const settings = await context.queryClient.ensureQueryData(settingsQuery);
    const page = await context.queryClient.ensureQueryData(
      readerQuery("page", { slug: "contact" }),
    );
    return { page, profile: settings.profile };
  },
  head: ({ loaderData }) =>
    readerHead({
      seo: loaderData?.page.seo,
      path: "/contact",
      title: `${loaderData?.page.kind === "page" ? loaderData.page.title : "Contact"} · Holavia`,
      description:
        (loaderData?.page.kind === "page" ? loaderData.page.meta_description : "") ||
        "Get in touch with Holavia.",
    }),
  component: StaticReaderPage,
  pendingMs: 0,
  pendingComponent: ReaderPending,
  errorComponent: ReaderError,
  notFoundComponent: ReaderNotFound,
});
function StaticReaderPage() {
  return <ReaderPage slug="contact" />;
}
