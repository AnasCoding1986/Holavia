import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, useHydrated } from "@tanstack/react-router";
import { Menu, Search, ArrowUpRight, ChevronDown, LayoutDashboard } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
import { checkCurrentUserIsOwner } from "@/lib/owner-client";

const nav = [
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
type NavTopic = { id: string; name: string; slug: string };
function BlogMenu({ topics }: { topics: NavTopic[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector<HTMLButtonElement>("button")?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);
  return (
    <div
      ref={ref}
      className="relative"
      onBlur={(e) => {
        if (!ref.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <Button
        variant="ghost"
        className="px-2"
        aria-expanded={open}
        aria-controls="blog-menu"
        onClick={() => setOpen(!open)}
      >
        Blog
        <ChevronDown className="size-4" aria-hidden="true" />
      </Button>
      {open && (
        <ul
          id="blog-menu"
          className="absolute left-0 top-full z-40 mt-2 flex min-w-48 flex-col gap-1 rounded-md border border-border bg-background p-2 shadow-soft"
        >
          {[{ id: "all", name: "All posts", slug: "" }, ...topics].map((topic) => (
            <li key={topic.id}>
              <Button asChild variant="ghost" className="w-full justify-start">
                {topic.slug ? (
                  <Link
                    to="/topics/$slug"
                    params={{ slug: topic.slug }}
                    onClick={() => setOpen(false)}
                  >
                    {topic.name}
                  </Link>
                ) : (
                  <Link to="/articles" onClick={() => setOpen(false)}>
                    {topic.name}
                  </Link>
                )}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
export function ReaderShell({ children }: { children: ReactNode }) {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const hydrated = useHydrated();
  const { data: owner } = useQuery({
    queryKey: ["reader-owner-navigation"],
    queryFn: checkCurrentUserIsOwner,
    enabled: hydrated,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });
  const isOwner = hydrated && owner?.status === "owner";
  const [searchOpen, setSearchOpen] = useState(false);
  const links = socialLinks(settings.social_links);
  return (
    <div className="reader-shell flex min-h-screen flex-col">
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
            <Logo size="md" lowPriority />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex">
            <BlogMenu topics={settings.topics} />
            {nav.map(({ to, label }) => (
              <Button key={to} asChild variant="ghost" className="px-2">
                <Link to={to} activeProps={{ className: "text-terracotta-text" }}>
                  {label}
                </Link>
              </Button>
            ))}
            {/* Reserve the same space before and after the client-only owner check. */}
            <div className="flex h-11 w-32 shrink-0 items-center">
              {isOwner && (
                <Button asChild variant="ghost" className="gap-2 px-2 text-sm">
                  <Link to="/dashboard">
                    <LayoutDashboard className="size-4" aria-hidden="true" />
                    Dashboard
                  </Link>
                </Button>
              )}
            </div>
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
                  <Logo size="md" lowPriority />
                  <span className="sr-only">Holavia menu</span>
                </SheetTitle>
                <SheetDescription className="sr-only">Reader navigation</SheetDescription>
                <nav aria-label="Mobile navigation" className="mt-8 flex flex-col gap-4">
                  <SheetClose asChild>
                    <Button variant="ghost" className="justify-start" asChild>
                      <Link to="/articles">Blog</Link>
                    </Button>
                  </SheetClose>
                  <ul
                    aria-label="Blog topics"
                    className="-mt-2 flex flex-col gap-1 border-l border-border pl-4 ml-4"
                  >
                    {settings.topics.map((topic) => (
                      <li key={topic.id}>
                        <SheetClose asChild>
                          <Button variant="ghost" className="w-full justify-start" asChild>
                            <Link to="/topics/$slug" params={{ slug: topic.slug }}>
                              {topic.name}
                            </Link>
                          </Button>
                        </SheetClose>
                      </li>
                    ))}
                  </ul>
                  {nav.map(({ to, label }) => (
                    <SheetClose key={to} asChild>
                      <Button variant="ghost" className="justify-start" asChild>
                        <Link to={to}>{label}</Link>
                      </Button>
                    </SheetClose>
                  ))}
                  <div className="min-h-11">
                    {isOwner && (
                      <SheetClose asChild>
                        <Button
                          variant="ghost"
                          className="w-full justify-start gap-2 text-sm"
                          asChild
                        >
                          <Link to="/dashboard">
                            <LayoutDashboard className="size-4" aria-hidden="true" />
                            Dashboard
                          </Link>
                        </Button>
                      </SheetClose>
                    )}
                  </div>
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
              {settings.footer_text || "Calm, practical notes on body, mind and soul."}
            </p>
          </div>
          <div className="flex flex-col gap-4 md:items-end">
            <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2">
              {[
                { to: "/about", label: "About" },
                { to: "/contact", label: "Contact" },
                { to: "/health-note", label: "How we write" },
                { to: "/privacy", label: "Privacy" },
              ].map(({ to, label }) => (
                <Button key={to} asChild variant="link" className="px-0">
                  <Link to={to}>{label}</Link>
                </Button>
              ))}
              <Button asChild variant="link" className="px-0">
                <a href="/rss.xml">RSS</a>
              </Button>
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
