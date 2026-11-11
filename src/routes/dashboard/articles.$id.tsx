import { createFileRoute, Link, useBlocker, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import type { Json } from "@/integrations/supabase/types";
import { ArrowLeft, Eye, Star, Trash2 } from "lucide-react";
import type { Editor } from "@tiptap/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ArticleEditor, snapshotOf, type EditorSnapshot } from "@/components/dashboard/article-editor";
import { ArticleEditorSkeleton } from "@/components/dashboard/article-editor-skeleton";
import { ArticlePreview } from "@/components/dashboard/article-preview";
import { PicturePicker } from "@/components/dashboard/picture-picker";
import { PublishPanel } from "@/components/dashboard/publish-panel";
import { englishDate } from "@/lib/public-types";
import { Picture } from "@/components/picture";
import { StatusChip } from "@/components/status-chip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteArticleFn,
  getArticleFn,
  listTopicsFn,
  saveDraftFn,
  setArticleFeaturedFn,
  setArticleStatusFn,
  updatePublishedFn,
} from "@/lib/articles.functions";
import type { ImageRow } from "@/lib/dashboard-types";
import { getImageFn } from "@/lib/images.functions";
import { countWords, readingTimeMinutes } from "@/lib/reading-time";
import { jsonDeepEqual } from "@/lib/json-equal";
import { slugify } from "@/lib/slug";
import { suggestExcerpt } from "@/lib/paste-normalize";
import { dashboardHead } from "@/lib/dashboard-head";

export const Route = createFileRoute("/dashboard/articles/$id")({
  head: () => dashboardHead("Edit article"),
  pendingComponent: ArticleEditorSkeleton,
  pendingMs: 0,
  loader: async ({ params }) => {
    const [article, topics] = await Promise.all([
      getArticleFn({ data: { id: params.id } }),
      listTopicsFn(),
    ]);
    const cover = article.cover_image_id
      ? await getImageFn({ data: { id: article.cover_image_id } })
      : null;
    return { article, topics, cover };
  },
  component: EditorPage,
});

type SaveState = "saved" | "saving" | "unsaved" | "offline" | "error";

type LocalCopy = {
  title: string;
  slug: string;
  topicId: string;
  excerpt: string;
  html: string;
  json: Record<string, unknown>;
  savedAt: number;
};

const SAVE_LABELS: Record<SaveState, string> = {
  saved: "Saved",
  saving: "Saving…",
  unsaved: "Unpublished changes",
  offline: "Offline — changes kept on this device",
  error: "Couldn't save — retrying",
};

function EditorPage() {
  const { article, topics, cover: initialCover } = Route.useLoaderData();
  const navigate = useNavigate();
  const setFeaturedAction = useServerFn(setArticleFeaturedFn);
  const previewButtonRef = useRef<HTMLButtonElement>(null);
  const previewPanelRef = useRef<HTMLDivElement>(null);
  const editRevisionRef = useRef(0);
  const saveInFlightRef = useRef(false);
  const editorRef = useRef<Editor | null>(null);

  const [title, setTitle] = useState(article.title);
  const [slug, setSlug] = useState(article.slug);
  const [slugTouched, setSlugTouched] = useState(false);
  const [topicId, setTopicId] = useState(article.topic_id);
  const [excerpt, setExcerpt] = useState(article.excerpt ?? "");
  const [status, setStatus] = useState(article.status);
  const [featured, setFeatured] = useState(article.featured);
  const [publishedAt, setPublishedAt] = useState(article.published_at);
  const [serverUpdatedAt, setServerUpdatedAt] = useState(article.updated_at);
  const [body, setBody] = useState<EditorSnapshot>({
    html: article.body_html,
    json: article.body_json as Record<string, unknown>,
    text: article.body_text,
  });
  const [cover, setCover] = useState<ImageRow | null>(initialCover);
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [restoreOffer, setRestoreOffer] = useState<LocalCopy | null>(null);
  const [publishIssues, setPublishIssues] = useState<string[]>([]);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [editorKey, setEditorKey] = useState(0);

  const isDraft = status === "draft";
  const storageKey = `holavia:article:${article.id}`;

  // Refs so timers and blockers always see the latest values.
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;
  const stateRef = useRef({ title, slug, topicId, excerpt, body, cover });
  stateRef.current = { title, slug, topicId, excerpt, body, cover };

  const readLocal = useCallback((): LocalCopy | null => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as LocalCopy) : null;
    } catch {
      return null;
    }
  }, [storageKey]);

  const writeLocal = useCallback(
    (copy: LocalCopy) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(copy));
      } catch {
        // Storage full or unavailable — the server copy is still safe.
      }
    },
    [storageKey],
  );

  const clearLocal = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore.
    }
  }, [storageKey]);

  // The live editor document is the source of truth for saves. React state
  // can predate the editor (initial load, restored copy), and saving a stale
  // snapshot is how deleted pictures used to come back.
  const liveBody = useCallback(
    (): EditorSnapshot =>
      editorRef.current ? snapshotOf(editorRef.current) : stateRef.current.body,
    [],
  );

  const currentCopy = useCallback((): LocalCopy => {
    const s = stateRef.current;
    const bodyNow = liveBody();
    return {
      title: s.title,
      slug: s.slug,
      topicId: s.topicId,
      excerpt: s.excerpt,
      html: bodyNow.html,
      json: bodyNow.json,
      savedAt: Date.now(),
    };
  }, [liveBody]);

  const saveDraft = useCallback(async () => {
    if (saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    const revision = editRevisionRef.current;
    const s = stateRef.current;
    const bodyNow = liveBody();
    setSaveState("saving");
    try {
      const row = await saveDraftFn({
        data: {
          id: article.id,
          title: s.title.trim() || "Untitled draft",
          slug: s.slug,
          topicId: s.topicId,
          excerpt: s.excerpt || null,
          bodyJson: bodyNow.json,
          bodyHtml: bodyNow.html,
          coverImageId: s.cover?.id ?? null,
        },
      });
      setServerUpdatedAt(row.updated_at);
      if (revision === editRevisionRef.current) {
        setSlug(row.slug);
        dirtyRef.current = false;
        setDirty(false);
        setSaveState("saved");
        clearLocal();
      } else {
        setSaveState("unsaved");
        window.setTimeout(() => {
          if (dirtyRef.current) void saveDraftRef.current();
        }, 1500);
      }
    } catch {
      writeLocal(currentCopy());
      setSaveState(navigator.onLine ? "error" : "offline");
      window.setTimeout(() => {
        if (dirtyRef.current) void saveDraftRef.current();
      }, 5000);
    } finally {
      saveInFlightRef.current = false;
    }
  }, [article.id, clearLocal, currentCopy, writeLocal, liveBody]);

  const saveDraftRef = useRef(saveDraft);
  saveDraftRef.current = saveDraft;

  // Mark dirty and route to the right saving behaviour.
  function markDirty() {
    editRevisionRef.current += 1;
    dirtyRef.current = true;
    setDirty(true);
    setSaveState("unsaved");
  }

  // Drafts autosave 1.5s after typing stops; published edits stay local.
  useEffect(() => {
    if (!dirty) return undefined;
    if (isDraft) {
      const timer = window.setTimeout(() => void saveDraftRef.current(), 1500);
      return () => window.clearTimeout(timer);
    }
    writeLocal(currentCopy());
    return undefined;
  }, [dirty, isDraft, title, slug, topicId, excerpt, body, cover, writeLocal, currentCopy]);

  // Offer to restore a newer local safety copy. The comparison uses the body
  // JSON, not the HTML: the editor's HTML carries data-* attributes the
  // server strips, so the two HTML strings never match even for identical
  // content and the dialog would appear when nothing changed.
  useEffect(() => {
    const local = readLocal();
    if (
      local &&
      local.savedAt > new Date(article.updated_at).getTime() &&
      !jsonDeepEqual(local.json, article.body_json)
    ) {
      setRestoreOffer(local);
    }
    // Only on first open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Warn before leaving with unsaved changes (browser unload).
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  // Warn before in-app navigation with unsaved changes.
  const blocker = useBlocker({
    shouldBlockFn: () => dirtyRef.current,
    withResolver: true,
  });

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    previewButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!previewOpen) return;
    previewPanelRef.current
      ?.querySelector<HTMLButtonElement>('button[aria-label="Close preview"]')
      ?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePreview();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [previewOpen, closePreview]);

  function onTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched) setSlug(slugify(value));
    markDirty();
  }

  function validateForPublish(): string[] {
    const issues: string[] = [];
    if (!title.trim()) issues.push("Add a title.");
    if (!body.text.trim()) issues.push("Add some body text.");
    if (!topicId) issues.push("Choose a topic.");
    if (!slug.trim()) issues.push("Add a slug.");
    return issues;
  }

  async function ensureDraftSaved(): Promise<boolean> {
    if (!dirtyRef.current) return true;
    try {
      await saveDraftRef.current();
      return true;
    } catch {
      return false;
    }
  }

  async function publish() {
    setBusy(true);
    try {
      if (isDraft && !(await ensureDraftSaved())) {
        toast.error("The latest changes could not be saved. Try again before publishing.");
        return;
      }
      const row = await setArticleStatusFn({ data: { id: article.id, status: "published" } });
      setStatus("published");
      setPublishedAt(row.published_at);
      setServerUpdatedAt(row.updated_at);
      setDirty(false);
      setSaveState("saved");
      clearLocal();
      toast.success("Published.", { description: "The article is now live on the site." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not publish.");
    } finally {
      setBusy(false);
      setPublishConfirm(false);
    }
  }

  async function unpublish() {
    setBusy(true);
    try {
      const row = await setArticleStatusFn({ data: { id: article.id, status: "draft" } });
      setStatus("draft");
      setFeatured(false);
      setServerUpdatedAt(row.updated_at);
      toast.success("Unpublished.", { description: "The article is back to a draft." });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not unpublish.");
    } finally {
      setBusy(false);
      setPublishConfirm(false);
    }
  }

  async function updateLive() {
    const s = stateRef.current;
    const bodyNow = liveBody();
    setBusy(true);
    setSaveState("saving");
    try {
      const row = await updatePublishedFn({
        data: {
          id: article.id,
          title: s.title.trim(),
          slug: s.slug,
          topicId: s.topicId,
          excerpt: s.excerpt || null,
          bodyJson: bodyNow.json,
          bodyHtml: bodyNow.html,
          coverImageId: s.cover?.id ?? null,
        },
      });
      setSlug(row.slug);
      setServerUpdatedAt(row.updated_at);
      setDirty(false);
      setSaveState("saved");
      clearLocal();
      toast.success("Article updated.", { description: "The changes are live." });
    } catch (error) {
      setSaveState("error");
      toast.error(error instanceof Error ? error.message : "Could not update the article.");
    } finally {
      setBusy(false);
    }
  }

  function discardChanges() {
    setTitle(article.title);
    setSlug(article.slug);
    setSlugTouched(false);
    setTopicId(article.topic_id);
    setExcerpt(article.excerpt ?? "");
    setCover(initialCover);
    setBody({
      html: article.body_html,
      json: article.body_json as Record<string, unknown>,
      text: article.body_text,
    });
    setEditorKey((k) => k + 1); // remount the editor with the server content
    setDirty(false);
    setSaveState("saved");
    clearLocal();
  }

  async function toggleFeatured() {
    setBusy(true);
    try {
      const nextFeatured = !featured;
      await setFeaturedAction({ data: { id: article.id, featured: nextFeatured } });
      setFeatured(nextFeatured);
      toast.success(featured ? "No longer featured." : "Featured.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update the featured article.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    setBusy(true);
    try {
      await deleteArticleFn({ data: { id: article.id } });
      clearLocal();
      setDirty(false);
      toast.success("Article deleted.");
      await navigate({
        to: "/dashboard/articles",
        search: { q: "", status: "all", topic: "", page: 1 },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the article.");
      setBusy(false);
    }
  }

  function restoreLocal(copy: LocalCopy) {
    setTitle(copy.title);
    setSlug(copy.slug);
    setSlugTouched(true);
    setTopicId(copy.topicId);
    setExcerpt(copy.excerpt);
    setBody({ html: copy.html, json: copy.json, text: "" });
    setEditorKey((k) => k + 1);
    setRestoreOffer(null);
    markDirty();
  }

  const excerptSuggestion = excerpt ? null : suggestExcerpt(body.json);

  const topicName = topics.find((t) => t.id === topicId)?.name ?? "—";
  const words = countWords(body.text);

  return (
    <div className="max-w-5xl">
      <div className="mb-6">
        <Link
          to="/dashboard/articles"
          search={{ q: "", status: "all", topic: "", page: 1 }}
          className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All articles
        </Link>
      </div>

      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <StatusChip status={isDraft ? "draft" : "published"} />
          {featured ? (
            <span className="inline-flex items-center gap-1 text-sm text-terracotta-text">
              <Star className="h-4 w-4 fill-terracotta text-terracotta" aria-hidden="true" />
              Featured
            </span>
          ) : null}
          <p className="truncate text-sm text-muted-foreground" role="status" aria-live="polite">
            {SAVE_LABELS[dirty && saveState === "saved" ? "unsaved" : saveState]}
          </p>
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <Button
            ref={previewButtonRef}
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Preview
          </Button>
          {isDraft ? (
            <Button
              size="sm"
              loading={busy}
              onClick={() => {
                const issues = validateForPublish();
                setPublishIssues(issues);
                if (issues.length === 0) setPublishConfirm(true);
              }}
            >
              Publish
            </Button>
          ) : (
            <>
              {dirty ? (
                <>
                  <Button size="sm" loading={busy} onClick={() => void updateLive()}>
                    Update article
                  </Button>
                  <Button variant="ghost" size="sm" onClick={discardChanges}>
                    Discard changes
                  </Button>
                </>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                loading={busy}
                onClick={() => setPublishConfirm(true)}
              >
                Unpublish
              </Button>
              <Button
                variant="outline"
                size="sm"
                aria-pressed={featured}
                disabled={busy}
                onClick={() => void toggleFeatured()}
              >
                <Star
                  className={featured ? "h-4 w-4 fill-terracotta text-terracotta" : "h-4 w-4"}
                  aria-hidden="true"
                />
                {featured ? "Unfeature" : "Feature"}
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-11 w-11 text-destructive"
            aria-label="Delete article"
            onClick={() => setDeleteConfirm(true)}
          >
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      </header>

      {publishIssues.length > 0 ? (
        <div className="mt-4 rounded-lg border border-warning/40 bg-warning/10 p-4" role="alert">
          <p className="font-medium text-warning">Before publishing:</p>
          <ul className="mt-1 list-inside list-disc text-sm text-warning">
            {publishIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="mt-8 space-y-6">
        <div className="space-y-2">
          <Label htmlFor="article-title">Title</Label>
          <Input
            id="article-title"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="A calm, specific title"
          />
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="article-slug">Slug</Label>
            <Input
              id="article-slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
                markDirty();
              }}
              aria-describedby="slug-note"
            />
            <p id="slug-note" className="text-sm text-muted-foreground">
              {isDraft
                ? "Made from the title until you edit it yourself."
                : "Changing the slug of a published article breaks links already shared."}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="article-topic">Topic</Label>
            <Select
              value={topicId}
              onValueChange={(v) => {
                setTopicId(v);
                markDirty();
              }}
            >
              <SelectTrigger id="article-topic">
                <SelectValue placeholder="Pick a topic" />
              </SelectTrigger>
              <SelectContent>
                {topics.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="article-excerpt">Excerpt</Label>
            <span className="text-sm text-muted-foreground">{excerpt.length}/200</span>
          </div>
          <Textarea
            id="article-excerpt"
            value={excerpt}
            maxLength={200}
            onChange={(e) => {
              setExcerpt(e.target.value);
              markDirty();
            }}
            placeholder="One or two calm sentences that invite the reader in."
          />
          {excerptSuggestion ? (
            <p className="text-sm text-muted-foreground">
              Suggestion: “{excerptSuggestion}”{" "}
              <button
                type="button"
                className="min-h-11 cursor-pointer font-medium text-terracotta-text underline underline-offset-2"
                onClick={() => {
                  setExcerpt(excerptSuggestion);
                  markDirty();
                }}
              >
                Use suggestion
              </button>
            </p>
          ) : null}
        </div>

        <div className="space-y-2">
          <Label id="cover-label">Cover picture</Label>
          {cover ? (
            <div className="space-y-2">
              <Picture
                storagePath={cover.storage_path}
                widths={cover.widths}
                width={cover.width}
                height={cover.height}
                alt={cover.alt_text}
                sizes="(min-width: 768px) 640px, 100vw"
                className="aspect-[16/9] w-full max-w-xl rounded-lg bg-muted object-cover"
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setCoverPickerOpen(true)}>
                  Change cover
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCover(null);
                    markDirty();
                  }}
                >
                  Remove cover
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <Button
                variant="outline"
                aria-describedby="cover-label"
                onClick={() => setCoverPickerOpen(true)}
              >
                Choose cover picture
              </Button>
            </div>
          )}
          <PicturePicker
            open={coverPickerOpen}
            onOpenChange={setCoverPickerOpen}
            title="Choose a cover picture"
            onSelect={(image) => {
              setCover(image);
              markDirty();
            }}
          />
        </div>

        <div className="space-y-2">
          <Label>Body</Label>
          <ArticleEditor
            key={editorKey}
            content={body.json as Json}
            editorRef={editorRef}
            onSnapshot={(snapshot) => {
              setBody(snapshot);
              markDirty();
            }}
          />
          <p className="text-sm text-muted-foreground">
            {words} {words === 1 ? "word" : "words"} · {readingTimeMinutes(body.text)} min read
          </p>
        </div>
      </div>

      <PublishPanel
        title={title}
        excerpt={excerpt}
        topicId={topicId}
        slug={article.slug}
        bodyHtml={body.html}
        cover={cover}
        published={!isDraft}
      />

      {/* Preview panel: overlay on phones, side panel on wide screens */}
      {previewOpen ? (
        <div
          ref={previewPanelRef}
          role="dialog"
          aria-label="Article preview"
          className="fixed inset-0 z-40 bg-background p-4 lg:inset-y-0 lg:left-auto lg:w-[480px] lg:border-l lg:border-border"
        >
          <ArticlePreview
            title={title}
            topicName={topicName}
            html={body.html}
            cover={cover}
            readingTime={readingTimeMinutes(body.text)}
            date={publishedAt ? englishDate(publishedAt) : "Not published yet"}
            onClose={closePreview}
          />
        </div>
      ) : null}

      {/* Restore unsaved changes */}
      <Dialog open={restoreOffer !== null} onOpenChange={(open) => !open && setRestoreOffer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restore unsaved changes?</DialogTitle>
            <DialogDescription>
              This device has a newer copy of this article than the saved version. Restore it, or
              discard it and keep the saved version.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                clearLocal();
                setRestoreOffer(null);
              }}
            >
              Discard
            </Button>
            <Button onClick={() => restoreOffer && restoreLocal(restoreOffer)}>Restore</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Publish / unpublish confirm */}
      <Dialog open={publishConfirm} onOpenChange={setPublishConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isDraft ? "Publish this article?" : "Unpublish this article?"}
            </DialogTitle>
            <DialogDescription>
              {isDraft
                ? "It will be visible to every reader on the public site. You can unpublish it later."
                : "It will leave the public site and become a draft again."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPublishConfirm(false)}>
              Cancel
            </Button>
            <Button loading={busy} onClick={() => void (isDraft ? publish() : unpublish())}>
              {isDraft ? "Publish" : "Unpublish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{article.title}”?</DialogTitle>
            <DialogDescription>
              This cannot be undone. The article and its search entry will be removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" loading={busy} onClick={() => void confirmDelete()}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Leave-with-unsaved-changes confirm (in-app navigation) */}
      <Dialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => !open && blocker.reset?.()}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Leave without saving?</DialogTitle>
            <DialogDescription>
              You have unsaved changes. A copy stays on this device, but leaving now means they are
              not on the site.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => blocker.reset?.()}>
              Keep editing
            </Button>
            <Button variant="destructive" onClick={() => blocker.proceed?.()}>
              Leave
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
