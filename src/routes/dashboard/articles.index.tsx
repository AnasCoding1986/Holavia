import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { formatDistanceToNow } from "date-fns";
import { FileText, MoreHorizontal, Plus, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ArticlePreview } from "@/components/dashboard/article-preview";
import { ArticleEditorSkeleton } from "@/components/dashboard/article-editor-skeleton";
import { EmptyState } from "@/components/empty-state";
import { StatusChip } from "@/components/status-chip";
import { TopicChip } from "@/components/topic-chip";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  createDraftFn,
  deleteArticleFn,
  listArticlesFn,
  listTopicsFn,
  setArticleFeaturedFn,
  setArticleStatusFn,
} from "@/lib/articles.functions";
import type { ArticleRow, TopicRow } from "@/lib/dashboard-types";
import { dashboardHead } from "@/lib/dashboard-head";

export const Route = createFileRoute("/dashboard/articles/")({
  head: () => dashboardHead("Articles"),
  validateSearch: (search) => ({
    q: typeof search["q"] === "string" ? search["q"] : "",
    status: typeof search["status"] === "string" ? search["status"] : "all",
    topic: typeof search["topic"] === "string" ? search["topic"] : "",
    page:
      typeof search["page"] === "number" &&
      Number.isFinite(search["page"]) &&
      (search["page"] as number) > 1
        ? Math.floor(search["page"] as number)
        : 1,
  }),
  component: ArticlesPage,
});

function relativeTime(iso: string): string {
  return formatDistanceToNow(new Date(iso), { addSuffix: true });
}

function RowActions({
  article,
  onPreview,
  onDelete,
  onUnpublish,
  onChanged,
}: {
  article: ArticleRow;
  onPreview: () => void;
  onDelete: () => void;
  onUnpublish: () => void;
  onChanged: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const setFeaturedAction = useServerFn(setArticleFeaturedFn);
  const published = article.status === "published";

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      onChanged();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-11 w-11" aria-label="Article actions">
          <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to="/dashboard/articles/$id" params={{ id: article.id }}>
            Edit
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onPreview}>Preview</DropdownMenuItem>
        <DropdownMenuItem
          disabled={busy}
          onSelect={() =>
            published
              ? onUnpublish()
              : run(
                  () =>
                    setArticleStatusFn({
                      data: { id: article.id, status: published ? "draft" : "published" },
                    }),
                  published ? "Article unpublished." : "Published.",
                )
          }
        >
          {published ? "Unpublish" : "Publish"}
        </DropdownMenuItem>
        {published ? (
          <DropdownMenuItem
            disabled={busy}
            onSelect={() =>
              run(
                () => setFeaturedAction({ data: { id: article.id, featured: !article.featured } }),
                article.featured ? "No longer featured." : "Featured.",
              )
            }
          >
            {article.featured ? "Unfeature" : "Feature"}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-destructive" onSelect={onDelete}>
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ArticlesPage() {
  const filters = Route.useSearch();
  const navigate = useNavigate({ from: "/dashboard/articles/" });
  const [qInput, setQInput] = useState(filters.q);
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState<ArticleRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArticleRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [unpublishTarget, setUnpublishTarget] = useState<ArticleRow | null>(null);
  const [unpublishing, setUnpublishing] = useState(false);

  const topicsQuery = useQuery({ queryKey: ["topics"], queryFn: () => listTopicsFn() });
  const topics: TopicRow[] = topicsQuery.data ?? [];
  const topicName = (id: string) => topics.find((t) => t.id === id)?.name ?? "—";

  const articlesQuery = useQuery({
    queryKey: ["articles", filters.q, filters.status, filters.topic, filters.page],
    queryFn: () =>
      listArticlesFn({
        data: { q: filters.q, status: filters.status, topicId: filters.topic, page: filters.page },
      }),
    placeholderData: keepPreviousData,
  });

  // Debounce the search box into the URL.
  useEffect(() => {
    if (qInput === filters.q) return;
    const timer = window.setTimeout(() => {
      void navigate({ search: (prev) => ({ ...prev, q: qInput, page: 1 }) });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [qInput, filters.q, navigate]);

  const rows = articlesQuery.data?.rows ?? [];
  const total = articlesQuery.data?.total ?? 0;
  const pageSize = articlesQuery.data?.pageSize ?? 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasFilters = filters.q !== "" || filters.status !== "all" || filters.topic !== "";

  async function newArticle() {
    setCreating(true);
    try {
      const { id } = await createDraftFn();
      await navigate({
        to: "/dashboard/articles/$id",
        params: { id },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create the draft.");
      setCreating(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteArticleFn({ data: { id: deleteTarget.id } });
      toast.success("Article deleted.");
      setDeleteTarget(null);
      await articlesQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the article.");
    } finally {
      setDeleting(false);
    }
  }

  async function confirmUnpublish() {
    if (!unpublishTarget) return;
    setUnpublishing(true);
    try {
      await setArticleStatusFn({ data: { id: unpublishTarget.id, status: "draft" } });
      setUnpublishTarget(null);
      toast.success("Article unpublished.");
      await articlesQuery.refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not unpublish the article.");
    } finally {
      setUnpublishing(false);
    }
  }

  if (creating) return <ArticleEditorSkeleton />;

  return (
    <div className="max-w-5xl">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-h2 text-foreground">Articles</h1>
          <p className="text-muted-foreground">Write, edit and publish.</p>
        </div>
        <Button onClick={() => void newArticle()} loading={creating}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          New article
        </Button>
      </header>

      <div className="mt-8 space-y-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-2">
            <Label htmlFor="article-search">Search by title</Label>
            <Input
              id="article-search"
              type="search"
              placeholder="Search titles…"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="article-topic">Topic</Label>
            <Select
              value={filters.topic || "all"}
              onValueChange={(v) =>
                void navigate({
                  search: (prev) => ({ ...prev, topic: v === "all" ? "" : v, page: 1 }),
                })
              }
            >
              <SelectTrigger id="article-topic" className="sm:w-44">
                <SelectValue placeholder="All topics" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All topics</SelectItem>
                {topics.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {[
            { value: "all", label: "All" },
            { value: "draft", label: "Draft" },
            { value: "published", label: "Published" },
          ].map((option) => (
            <TopicChip
              key={option.value}
              label={option.label}
              selected={filters.status === option.value}
              onSelect={() =>
                void navigate({ search: (prev) => ({ ...prev, status: option.value, page: 1 }) })
              }
            />
          ))}
        </div>
      </div>

      {articlesQuery.isPending ? (
        <div className="mt-8 space-y-4" aria-label="Loading articles">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : articlesQuery.isError ? (
        <EmptyState
          className="mt-8"
          icon={FileText}
          line="The articles could not be loaded. Please try again."
          action={
            <Button size="sm" variant="secondary" onClick={() => void articlesQuery.refetch()}>
              Try again
            </Button>
          }
        />
      ) : rows.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={FileText}
          line={
            hasFilters
              ? "Nothing matches these filters. Try a different search."
              : "No articles yet. When you write one, it will appear here."
          }
          action={
            hasFilters ? undefined : (
              <Button size="sm" onClick={() => void newArticle()} loading={creating}>
                Write the first article
              </Button>
            )
          }
        />
      ) : (
        <>
          {/* Desktop table */}
          <table className="mt-8 hidden w-full text-left md:table">
            <thead>
              <tr className="border-b border-border text-sm text-muted-foreground">
                <th className="py-2 pr-4 font-medium">Title</th>
                <th className="py-2 pr-4 font-medium">Topic</th>
                <th className="py-2 pr-4 font-medium">Status</th>
                <th className="py-2 pr-4 font-medium">Featured</th>
                <th className="py-2 pr-4 font-medium">Last edited</th>
                <th className="py-2 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b border-border">
                  <td className="max-w-0 py-3 pr-4">
                    <Link
                      to="/dashboard/articles/$id"
                      params={{ id: a.id }}
                      className="block truncate font-medium text-foreground hover:text-terracotta-text"
                    >
                      {a.title}
                    </Link>
                  </td>
                  <td className="py-3 pr-4 text-muted-foreground">{topicName(a.topic_id)}</td>
                  <td className="py-3 pr-4">
                    <StatusChip status={a.status === "published" ? "published" : "draft"} />
                  </td>
                  <td className="py-3 pr-4">
                    {a.featured ? (
                      <Star
                        className="h-5 w-5 fill-terracotta text-terracotta"
                        aria-label="Featured"
                      />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-sm text-muted-foreground">
                    {relativeTime(a.updated_at)}
                  </td>
                  <td className="py-3 text-right">
                    <RowActions
                      article={a}
                      onPreview={() => setPreview(a)}
                      onDelete={() => setDeleteTarget(a)}
                      onUnpublish={() => setUnpublishTarget(a)}
                      onChanged={() => void articlesQuery.refetch()}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Phone: stacked cards */}
          <ul className="mt-8 space-y-4 md:hidden">
            {rows.map((a) => (
              <li key={a.id} className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to="/dashboard/articles/$id"
                    params={{ id: a.id }}
                    className="min-w-0 font-medium text-foreground"
                  >
                    <span className="block truncate">{a.title}</span>
                  </Link>
                  <RowActions
                    article={a}
                    onPreview={() => setPreview(a)}
                    onDelete={() => setDeleteTarget(a)}
                    onUnpublish={() => setUnpublishTarget(a)}
                    onChanged={() => void articlesQuery.refetch()}
                  />
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <StatusChip status={a.status === "published" ? "published" : "draft"} />
                  <span>{topicName(a.topic_id)}</span>
                  {a.featured ? (
                    <Star
                      className="h-4 w-4 fill-terracotta text-terracotta"
                      aria-label="Featured"
                    />
                  ) : null}
                  <span>· {relativeTime(a.updated_at)}</span>
                </p>
              </li>
            ))}
          </ul>

          <nav className="mt-8 flex items-center justify-between" aria-label="Article list pages">
            <Button
              variant="outline"
              disabled={filters.page <= 1}
              onClick={() =>
                void navigate({ search: (prev) => ({ ...prev, page: prev.page - 1 }) })
              }
            >
              Previous
            </Button>
            <p className="text-sm text-muted-foreground">
              Page {filters.page} of {totalPages}
            </p>
            <Button
              variant="outline"
              disabled={filters.page >= totalPages}
              onClick={() =>
                void navigate({ search: (prev) => ({ ...prev, page: prev.page + 1 }) })
              }
            >
              Next
            </Button>
          </nav>
        </>
      )}

      <Dialog
        open={unpublishTarget !== null}
        onOpenChange={(open) => !open && setUnpublishTarget(null)}
      >
        <DialogContent>
          <DialogTitle>Unpublish this article?</DialogTitle>
          <p className="text-muted-foreground">
            It will leave the public site and become a draft again.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setUnpublishTarget(null)}>
              Cancel
            </Button>
            <Button loading={unpublishing} onClick={() => void confirmUnpublish()}>
              Unpublish
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteTarget !== null} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogTitle>Delete “{deleteTarget?.title}”?</DialogTitle>
          <p className="text-muted-foreground">
            This cannot be undone. The article and its search entry will be removed.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" loading={deleting} onClick={() => void confirmDelete()}>
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="flex h-[80vh] max-w-3xl flex-col">
          <DialogTitle className="sr-only">Preview of {preview?.title}</DialogTitle>
          {preview ? (
            <ArticlePreview
              title={preview.title}
              topicName={topicName(preview.topic_id)}
              html={preview.body_html}
              readingTime={preview.reading_time_minutes}
              date={
                preview.published_at
                  ? new Date(preview.published_at).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "Not published yet"
              }
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
