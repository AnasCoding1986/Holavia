import { createFileRoute, Link, notFound, useBlocker } from "@tanstack/react-router";
import { ArrowLeft, Eye } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ArticleEditor, type EditorSnapshot } from "@/components/dashboard/article-editor";
import { ArticleEditorSkeleton } from "@/components/dashboard/article-editor-skeleton";
import { ArticlePreview } from "@/components/dashboard/article-preview";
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
import type { Json } from "@/integrations/supabase/types";
import { PAGE_SLUGS } from "@/lib/backup-schema";
import { dashboardHead } from "@/lib/dashboard-head";
import { getPageFn, savePageFn } from "@/lib/site.functions";

type PageSlug = (typeof PAGE_SLUGS)[number];
const isPageSlug = (s: string): s is PageSlug => (PAGE_SLUGS as readonly string[]).includes(s);

export const Route = createFileRoute("/dashboard/pages/$slug")({
  head: () => dashboardHead("Edit page"),
  pendingComponent: ArticleEditorSkeleton,
  pendingMs: 0,
  loader: async ({ params }) => {
    if (!isPageSlug(params.slug)) throw notFound();
    return getPageFn({ data: { slug: params.slug } });
  },
  component: PageEditor,
});

type LocalCopy = { title: string; html: string; json: Record<string, unknown>; savedAt: number };

function PageEditor() {
  const page = Route.useLoaderData();
  const slug = page.slug as PageSlug;
  const storageKey = `holavia:page:${slug}`;
  const previewButtonRef = useRef<HTMLButtonElement>(null);

  const [saved, setSaved] = useState({
    title: page.title,
    body: { html: page.body_html, json: page.body_json as Record<string, unknown>, text: "" },
    updatedAt: page.updated_at,
  });
  const [title, setTitle] = useState(page.title);
  const [body, setBody] = useState<EditorSnapshot>(saved.body);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editorKey, setEditorKey] = useState(0);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [restoreOffer, setRestoreOffer] = useState<LocalCopy | null>(null);

  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty;

  const clearLocal = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore.
    }
  }, [storageKey]);

  // Pages are always public: edits stay on this device until "Save page".
  useEffect(() => {
    if (!dirty) return;
    try {
      const copy: LocalCopy = { title, html: body.html, json: body.json, savedAt: Date.now() };
      localStorage.setItem(storageKey, JSON.stringify(copy));
    } catch {
      // Storage full or unavailable.
    }
  }, [dirty, title, body, storageKey]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      const local = raw ? (JSON.parse(raw) as LocalCopy) : null;
      if (local && local.savedAt > Date.parse(page.updated_at) && local.html !== page.body_html) {
        setRestoreOffer(local);
      }
    } catch {
      // Ignore a broken local copy.
    }
    // Only on first open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  const blocker = useBlocker({ shouldBlockFn: () => dirtyRef.current, withResolver: true });

  const closePreview = useCallback(() => {
    setPreviewOpen(false);
    previewButtonRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closePreview();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [previewOpen, closePreview]);

  function markDirty() {
    dirtyRef.current = true;
    setDirty(true);
  }

  async function save() {
    if (!title.trim()) {
      toast.error("Please give the page a title.");
      return;
    }
    setSaving(true);
    try {
      const row = await savePageFn({
        data: { slug, title: title.trim(), bodyJson: body.json, bodyHtml: body.html },
      });
      setSaved({ title: title.trim(), body, updatedAt: row.updated_at });
      dirtyRef.current = false;
      setDirty(false);
      clearLocal();
      toast.success("Saved. It can take up to 5 minutes to appear on the site.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the page.");
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    setTitle(saved.title);
    setBody(saved.body);
    setEditorKey((k) => k + 1);
    dirtyRef.current = false;
    setDirty(false);
    clearLocal();
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-6">
        <Link
          to="/dashboard/pages"
          className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          All pages
        </Link>
      </div>

      <header className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {dirty ? "Unsaved changes" : "Saved — live on the site"}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            ref={previewButtonRef}
            variant="outline"
            size="sm"
            onClick={() => setPreviewOpen(true)}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            Preview
          </Button>
          {dirty ? (
            <Button variant="ghost" size="sm" onClick={discard}>
              Discard changes
            </Button>
          ) : null}
          <Button size="sm" loading={saving} disabled={!dirty} onClick={() => void save()}>
            Save page
          </Button>
        </div>
      </header>

      <div className="mt-8 space-y-6">
        <div className="space-y-2">
          <Label htmlFor="page-title">Title</Label>
          <Input
            id="page-title"
            value={title}
            maxLength={200}
            onChange={(e) => {
              setTitle(e.target.value);
              markDirty();
            }}
          />
        </div>
        <div className="space-y-2">
          <Label>Body</Label>
          <ArticleEditor
            key={editorKey}
            content={body.json as Json}
            onSnapshot={(snapshot) => {
              setBody(snapshot);
              markDirty();
            }}
          />
        </div>
      </div>

      {previewOpen ? (
        <div
          role="dialog"
          aria-label="Page preview"
          className="fixed inset-0 z-40 bg-background p-4 lg:inset-y-0 lg:left-auto lg:w-[480px] lg:border-l lg:border-border"
        >
          <ArticlePreview
            hideMeta
            title={title}
            topicName=""
            html={body.html}
            readingTime={0}
            date=""
            onClose={closePreview}
          />
        </div>
      ) : null}

      <Dialog open={restoreOffer !== null} onOpenChange={(open) => !open && setRestoreOffer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restore unsaved changes?</DialogTitle>
            <DialogDescription>
              This device has a newer copy of this page than the saved version. Restore it, or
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
            <Button
              onClick={() => {
                if (!restoreOffer) return;
                setTitle(restoreOffer.title);
                setBody({ html: restoreOffer.html, json: restoreOffer.json, text: "" });
                setEditorKey((k) => k + 1);
                setRestoreOffer(null);
                markDirty();
              }}
            >
              Restore
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
