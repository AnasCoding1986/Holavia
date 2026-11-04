import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Menu, Search, ArrowUpRight } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { Button } from "./reader-button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
  SheetClose,
} from "@/components/ui/sheet";
import { settingsQuery } from "@/lib/public-query";
import { socialLinks } from "@/lib/public-types";

const nav = [
  { to: "/articles", label: "Articles" },
  { to: "/topics", label: "Topics" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;
export function ReaderSearch({ id = "reader-search" }: { id?: string }) {
  return (
    <form action="/search" method="get" role="search" className="flex min-w-0 gap-2">
      <label htmlFor={id} className="sr-only">
        Search articles
      </label>
      <Input
        id={id}
        name="q"
        type="search"
        placeholder="Search notes…"
        maxLength={300}
        // Browser extensions (password managers, autofill) inject inline styles before hydration.
        suppressHydrationWarning
      />
      <Button size="icon" variant="ghost" type="submit" aria-label="Search">
        <Search />
      </Button>
    </form>
  );
}
export function ReaderShell({ children }: { children: ReactNode }) {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const [searchOpen, setSearchOpen] = useState(false);
  const links = socialLinks(settings.social_links);
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-4"
      >
        Skip to content
      </a>
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-6 sm:px-8">
          <Link
            to="/"
            aria-label="Holavia home"
            className="-my-1 inline-flex min-h-11 shrink-0 items-center py-1"
          >
            <Logo size="md" />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
            {nav.map(({ to, label }) => (
              <Button key={to} asChild variant="ghost" className="px-2">
                <Link to={to} activeProps={{ className: "text-terracotta-text" }}>
                  {label}
                </Link>
              </Button>
            ))}
          </nav>
          <div className="hidden w-64 lg:block">
            <ReaderSearch />
          </div>
          <div className="flex gap-2 lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open search"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen(!searchOpen)}
            >
              <Search />
            </Button>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open menu">
                  <Menu />
                </Button>
              </SheetTrigger>
              <SheetContent className="p-8 [&>button]:min-h-11 [&>button]:min-w-11">
                <SheetTitle className="pr-8 [&>img]:max-w-full [&>img]:h-auto">
                  <Logo size="md" />
                  <span className="sr-only">Holavia menu</span>
                </SheetTitle>
                <SheetDescription className="sr-only">Reader navigation</SheetDescription>
                <nav aria-label="Mobile navigation" className="mt-8 flex flex-col gap-4">
                  {nav.map(({ to, label }) => (
                    <SheetClose key={to} asChild>
                      <Button variant="ghost" className="justify-start" asChild>
                        <Link to={to}>{label}</Link>
                      </Button>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
        {searchOpen && (
          <div className="mx-auto max-w-6xl px-4 pb-6 sm:px-8 lg:hidden">
            <ReaderSearch id="mobile-search" />
          </div>
        )}
      </header>
      <main id="content" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        {children}
      </main>
      <footer className="mt-16 border-t border-border bg-secondary/30">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-8 md:grid-cols-2">
          <div>
            <p className="font-serif text-h3">{settings.blog_title}</p>
            <p className="mt-4 max-w-md text-muted-foreground">
              {settings.footer_text || "Calm, practical notes on food, sleep, mind and movement."}
            </p>
          </div>
          <div className="flex flex-col gap-4 md:items-end">
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2">
              {[
                { to: "/about", label: "About" },
                { to: "/contact", label: "Contact" },
                { to: "/health-note", label: "Health note" },
                { to: "/privacy", label: "Privacy" },
              ].map(({ to, label }) => (
                <Button key={to} asChild variant="link" className="px-0">
                  <Link to={to}>{label}</Link>
                </Button>
              ))}
            </nav>
            {links.length > 0 && (
              <div className="flex flex-wrap gap-4">
                {links.map(({ label, url }) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 text-sm capitalize"
                  >
                    {label}
                    <ArrowUpRight className="size-4" />
                  </a>
                ))}
              </div>
            )}
            <p className="text-sm text-muted-foreground">
              © {new Date().getUTCFullYear()} {settings.blog_title}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
