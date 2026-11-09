import { useSuspenseQuery } from "@tanstack/react-query";
import { Picture } from "@/components/picture";
import { readerQuery, settingsQuery } from "@/lib/public-query";
import { resolveMediaHtml } from "@/lib/media";
import { socialLinks } from "@/lib/public-types";
import { usableAccessKey } from "@/lib/contact-form";
import { lazy, Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
const ContactForm = lazy(() => import("./contact-form").then((m) => ({ default: m.ContactForm })));

export function ReaderPage({ slug }: { slug: string }) {
  const { data } = useSuspenseQuery(readerQuery("page", { slug }));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  if (data.kind !== "page") return null;
  const links = socialLinks(settings.social_links);
  const accessKey = usableAccessKey(
    import.meta.env["VITE_WEB3FORMS_ACCESS_KEY"] as string | undefined,
  );
  return (
    <div
      className={`mx-auto px-4 py-12 sm:px-8 ${slug === "contact" && accessKey ? "max-w-5xl" : "max-w-3xl"}`}
    >
      <h1 className="text-h1">{data.title}</h1>
      {slug === "about" && settings.profile && (
        <div className="mt-8 aspect-[4/3] overflow-hidden rounded-lg">
          <Picture
            {...settings.profile}
            storagePath={settings.profile.storage_path}
            alt={settings.profile.alt_text}
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <div
        className={
          slug === "contact" && accessKey
            ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start lg:gap-12"
            : undefined
        }
      >
        <div>
          {data.body_html.replace(/<[^>]*>/g, "").trim() || data.body_html.includes("<img") ? (
            <div
              className="prose-article mt-8 break-words"
              dangerouslySetInnerHTML={{ __html: resolveMediaHtml(data.body_html) }}
            />
          ) : (
            <p className="mt-8 text-muted-foreground">
              This page is being written. Please check back soon.
            </p>
          )}
          {slug === "contact" && (links.length > 0 || settings.contact_email) && (
            <address className="mt-8 border-t border-border pt-8 not-italic">
              {settings.contact_email && (
                <a
                  className="inline-flex min-h-11 items-center break-all text-terracotta-text underline"
                  href={`mailto:${settings.contact_email}`}
                >
                  {settings.contact_email}
                </a>
              )}
              {links.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-6">
                  {links.map(({ label, url }) => (
                    <a
                      key={url}
                      className="inline-flex min-h-11 items-center capitalize text-terracotta-text underline"
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {label}
                    </a>
                  ))}
                </div>
              )}
            </address>
          )}
        </div>
        {slug === "contact" && accessKey && (
          <Suspense
            fallback={
              <div className="mt-12 min-h-96" aria-busy="true">
                <Skeleton className="h-96 w-full" />
              </div>
            }
          >
            <ContactForm accessKey={accessKey} email={settings.contact_email || null} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
