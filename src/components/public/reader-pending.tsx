import { useLocation } from "@tanstack/react-router";
import { Skeleton } from "@/components/ui/skeleton";

function Cards() {
  return (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {[1, 2, 3].map((i) => (
        <div key={i}>
          <Skeleton className="aspect-[16/9] w-full" />
          <Skeleton className="mt-4 h-6 w-24" />
          <Skeleton className="mt-4 h-16 w-full" />
          <Skeleton className="mt-4 h-24 w-full" />
        </div>
      ))}
    </div>
  );
}
/** Route-shaped placeholders; content length still determines the final height. */
export function ReaderPending() {
  const { pathname } = useLocation();
  const staticPage = ["/about", "/contact", "/privacy", "/health-note"].includes(pathname);
  const article = pathname.startsWith("/articles/");
  return (
    <div aria-label="Loading notes" aria-busy="true" className="min-w-0">
      {pathname === "/" ? (
        <>
          <section className="border-b border-border">
            <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-8 md:flex-row md:items-center md:justify-between md:gap-16 md:py-16">
              <div className="w-full max-w-2xl">
                <Skeleton className="h-24 w-full md:h-16" />
                <Skeleton className="mt-4 h-16 max-w-xl md:mt-6 md:h-8" />
                <Skeleton className="mt-6 h-11 w-40 md:mt-8" />
              </div>
              <Skeleton className="hidden h-64 w-64 shrink-0 md:block" />
            </div>
          </section>
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <section className="grid items-center gap-6 border-b border-sage py-8 md:grid-cols-2 md:gap-12 md:py-24">
              <Skeleton className="aspect-[16/9] w-full" />
              <div>
                <Skeleton className="h-6 w-24" />
                <Skeleton className="mt-4 h-24 w-full" />
                <Skeleton className="mt-4 h-24 w-full" />
                <Skeleton className="mt-4 h-11 w-40" />
              </div>
            </section>
            <section className="py-8 md:py-16">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="mt-6 h-11 w-64" />
            </section>
          </div>
        </>
      ) : (
        <div
          className={
            staticPage
              ? "mx-auto max-w-3xl px-4 py-12 sm:px-8"
              : "mx-auto max-w-6xl px-4 py-12 sm:px-8"
          }
        >
          <div className={article ? "mx-auto max-w-3xl" : ""}>
            {article && <Skeleton className="mb-2 h-11 w-32" />}
            <Skeleton className={article ? "h-32 w-full sm:h-24" : "h-12 w-64"} />
            <Skeleton className="mt-6 h-8 w-48" />
          </div>
          {staticPage || article ? (
            <div className="mx-auto mt-12 max-w-[65ch]">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="mt-8 h-32 w-full" />
              <Skeleton className="mt-8 h-64 w-full" />
            </div>
          ) : pathname === "/topics" ? (
            <div className="mt-12 divide-y divide-border">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
            </div>
          ) : (
            <>
              {pathname === "/search" && <Skeleton className="mt-8 h-11 w-full max-w-xl" />}
              <div className="mt-12">
                <Cards />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
